import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { spawn } from "node:child_process";
import {
  access,
  copyFile,
  mkdir,
  mkdtemp,
  open,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { cpus } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_FRAME_COUNT = 1078;
const CHECKED_FRAME_BASELINE_BYTES = 79_175_168;
const MAX_FRAME_BYTES = 96 * 1024 * 1024;
const MAX_WEBM_BYTES = 52 * 1024 * 1024;
const APPROVED_STORY_SOURCE_SHA256 =
  "e560c3c9e2d77d6ef21bd7c4b0efbc44f79584a218f441fec7e7b18e7c75a706";
const APPROVED_AUDIO_SOURCE_SHA256 =
  "953aad53a0d5c1548cf3e8a4ffe159049e96ffd175ef8bcdcd580ad0323b77c9";
const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDirectory, "..");
const defaultStorySource = "/Users/jonathanferreira/Desktop/lalostory.mp4";
const defaultAudioSource =
  "/Users/jonathanferreira/Documents/app_projects/LyricVids/Lalo Master 4.wav";
const storySource = resolve(process.env.LALO_STORY_SOURCE ?? defaultStorySource);
const audioSource = resolve(process.env.LALO_AUDIO_SOURCE ?? defaultAudioSource);

const videoDirectory = join(projectRoot, "public/assets/video");
const audioDirectory = join(projectRoot, "public/assets/audio");
const framesDirectory = join(projectRoot, "public/assets/frames");
const productionFramesDirectory = join(framesDirectory, "lalo-story");
const lockPath = join(framesDirectory, ".lalo-media-prepare.lock");
const liveOutputs = {
  mp4: join(videoDirectory, "lalo-story.mp4"),
  webm: join(videoDirectory, "lalo-story.webm"),
  poster: join(videoDirectory, "lalo-story-poster.jpg"),
  audio: join(audioDirectory, "lalo-master-4.mp3"),
  manifest: join(projectRoot, "public/assets/media-manifest.json"),
};

function megabytes(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fail(message) {
  throw new Error(message);
}

async function run(command, args) {
  await new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(command, args, { stdio: "inherit" });
    child.on("error", rejectPromise);
    child.on("exit", (code, signal) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      const outcome = signal ? `signal ${signal}` : `exit code ${code}`;
      rejectPromise(new Error(`${command} failed with ${outcome}`));
    });
  });
}

async function capture(command, args) {
  return await new Promise((resolvePromise, rejectPromise) => {
    let stdout = "";
    let stderr = "";
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });

    child.stdout.on("data", (data) => {
      stdout += data;
    });
    child.stderr.on("data", (data) => {
      stderr += data;
    });
    child.on("error", rejectPromise);
    child.on("exit", (code, signal) => {
      if (code === 0) {
        resolvePromise(stdout || stderr);
        return;
      }

      const outcome = signal ? `signal ${signal}` : `exit code ${code}`;
      rejectPromise(
        new Error(`${command} failed with ${outcome}: ${(stderr || stdout).trim()}`),
      );
    });
  });
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function hashFile(path) {
  return await new Promise((resolvePromise, rejectPromise) => {
    const hash = createHash("sha256");
    const stream = createReadStream(path);
    stream.on("data", (data) => hash.update(data));
    stream.on("error", rejectPromise);
    stream.on("end", () => resolvePromise(hash.digest("hex")));
  });
}

function validateSourceHashes(storyHash, audioHash) {
  if (storyHash !== APPROVED_STORY_SOURCE_SHA256) {
    fail(
      `Story source SHA-256 ${storyHash} does not match approved master ${APPROVED_STORY_SOURCE_SHA256}.`,
    );
  }
  if (audioHash !== APPROVED_AUDIO_SOURCE_SHA256) {
    fail(
      `Audio source SHA-256 ${audioHash} does not match approved master ${APPROVED_AUDIO_SOURCE_SHA256}.`,
    );
  }
}

async function resolveCwebp() {
  if (process.env.CWEBP_BIN) {
    const version = await capture(process.env.CWEBP_BIN, ["-version"]);
    return { command: process.env.CWEBP_BIN, version };
  }

  const command = (await capture("which", ["cwebp"])).trim().split(/\r?\n/)[0];
  if (!command) {
    fail("Unable to find cwebp on PATH. Set CWEBP_BIN to its executable path.");
  }

  const version = await capture(command, ["-version"]);
  return { command, version };
}

async function probe(path) {
  return JSON.parse(
    await capture("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      path,
    ]),
  );
}

function videoStream(media, label) {
  const stream = media.streams.find((entry) => entry.codec_type === "video");
  if (!stream) {
    fail(`${label} does not contain a video stream.`);
  }
  return stream;
}

function assertSourceDimensions(stream, sourceVideo, label) {
  if (stream.width !== sourceVideo.width || stream.height !== sourceVideo.height) {
    fail(
      `${label} dimensions ${stream.width}x${stream.height} do not match source ${sourceVideo.width}x${sourceVideo.height}.`,
    );
  }
}

async function convertFrames(cwebp, pngFiles, pngDirectory, webpDirectory) {
  const concurrency = Math.min(4, Math.max(1, cpus().length - 1));
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < pngFiles.length) {
      const frameIndex = nextIndex;
      nextIndex += 1;
      const pngName = pngFiles[frameIndex];
      const webpName = pngName.replace(/\.png$/, ".webp");

      await run(cwebp, [
        "-quiet",
        "-q",
        "80",
        "-m",
        "6",
        "-sharp_yuv",
        join(pngDirectory, pngName),
        "-o",
        join(webpDirectory, webpName),
      ]);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
}

async function validateOutputs(staged, sourceVideo, storyHash) {
  const [mp4, webm, poster, audio] = await Promise.all([
    stat(staged.mp4),
    stat(staged.webm),
    stat(staged.poster),
    stat(staged.audio),
  ]);
  for (const [label, output] of Object.entries({ mp4, webm, poster, audio })) {
    if (output.size === 0) {
      fail(`Staged ${label} output is empty.`);
    }
  }

  const copiedStoryHash = await hashFile(staged.mp4);
  if (copiedStoryHash !== storyHash) {
    fail("Staged MP4 is not byte-for-byte equal to the supplied story source.");
  }

  const frameFiles = (await readdir(staged.frames))
    .filter((file) => /^frame-\d{4}\.webp$/.test(file))
    .sort();
  const frameSizes = await Promise.all(
    frameFiles.map(async (file) => (await stat(join(staged.frames, file))).size),
  );
  const frameBytes = frameSizes.reduce((total, bytes) => total + bytes, 0);

  if (frameFiles.length !== EXPECTED_FRAME_COUNT) {
    fail(`Expected ${EXPECTED_FRAME_COUNT} WebP frames, generated ${frameFiles.length}.`);
  }
  if (frameBytes > MAX_FRAME_BYTES) {
    fail(
      `Frame output is ${megabytes(frameBytes)}, exceeding the ${megabytes(MAX_FRAME_BYTES)} limit.`,
    );
  }
  if (webm.size > MAX_WEBM_BYTES) {
    fail(
      `WebM output is ${megabytes(webm.size)}, exceeding the ${megabytes(MAX_WEBM_BYTES)} limit.`,
    );
  }

  const [webmProbe, posterProbe, frameProbe, audioProbe] = await Promise.all([
    probe(staged.webm),
    probe(staged.poster),
    probe(join(staged.frames, "frame-0000.webp")),
    probe(staged.audio),
  ]);
  const webmVideo = videoStream(webmProbe, "WebM");
  const posterVideo = videoStream(posterProbe, "Poster");
  const frameVideo = videoStream(frameProbe, "WebP frame");
  const audioStream = audioProbe.streams.find((stream) => stream.codec_type === "audio");

  if (webmVideo.codec_name !== "vp9" || webmProbe.streams.some((s) => s.codec_type === "audio")) {
    fail("Staged WebM must contain VP9 video without audio.");
  }
  if (webmVideo.avg_frame_rate !== sourceVideo.avg_frame_rate) {
    fail("Staged WebM frame rate does not match the source video.");
  }
  if (posterVideo.codec_name !== "mjpeg") {
    fail("Staged poster is not JPEG.");
  }
  if (frameVideo.codec_name !== "webp") {
    fail("Staged scrub frame is not WebP.");
  }
  if (!audioStream || audioStream.codec_name !== "mp3" || audioStream.bit_rate !== "320000") {
    fail("Staged audio must be a 320 kbps MP3.");
  }

  assertSourceDimensions(webmVideo, sourceVideo, "WebM");
  assertSourceDimensions(posterVideo, sourceVideo, "Poster");
  assertSourceDimensions(frameVideo, sourceVideo, "WebP frame");

  return { mp4, webm, poster, audio, frameFiles, frameBytes, copiedStoryHash };
}

function createManifest(generated, encoderVersions) {
  return {
    schemaVersion: 1,
    sources: {
      storyVideo: {
        assetName: "lalostory.mp4",
        sha256: APPROVED_STORY_SOURCE_SHA256,
      },
      masterAudio: {
        assetName: "Lalo Master 4.wav",
        sha256: APPROVED_AUDIO_SOURCE_SHA256,
      },
    },
    outputs: {
      storyMp4: {
        url: "/assets/video/lalo-story.mp4",
        bytes: generated.mp4.size,
        sha256: generated.copiedStoryHash,
        mode: "byte-for-byte-copy",
      },
      storyWebm: {
        url: "/assets/video/lalo-story.webm",
        bytes: generated.webm.size,
      },
      storyPoster: {
        url: "/assets/video/lalo-story-poster.jpg",
        bytes: generated.poster.size,
      },
      laloMasterMp3: {
        url: "/assets/audio/lalo-master-4.mp3",
        bytes: generated.audio.size,
      },
      storyFrames: {
        directoryUrl: "/assets/frames/lalo-story",
        frameUrlPattern: "/assets/frames/lalo-story/frame-%04d.webp",
        count: generated.frameFiles.length,
        fps: 24,
        totalBytes: generated.frameBytes,
      },
    },
    encoding: {
      storyWebm: {
        codec: "libvpx-vp9",
        audio: false,
        pixelFormat: "yuv420p",
        crf: 30,
        bitrate: 0,
        deadline: "good",
        cpuUsed: 2,
        rowMt: true,
        tileColumns: 2,
      },
      storyFrames: {
        codec: "cwebp",
        quality: 80,
        method: 6,
        sharpYuv: true,
      },
      laloMasterMp3: {
        codec: "libmp3lame",
        bitrate: "320k",
      },
    },
    encoders: encoderVersions,
  };
}

async function validateManifest(path, generated) {
  const manifestStat = await stat(path);
  if (manifestStat.size === 0) {
    fail("Staged media manifest is empty.");
  }

  const manifestText = await readFile(path, "utf8");
  if (manifestText.includes("/Users/")) {
    fail("Staged media manifest must not contain absolute local paths.");
  }

  const manifest = JSON.parse(manifestText);
  if (
    manifest.schemaVersion !== 1 ||
    manifest.sources?.storyVideo?.sha256 !== APPROVED_STORY_SOURCE_SHA256 ||
    manifest.sources?.masterAudio?.sha256 !== APPROVED_AUDIO_SOURCE_SHA256 ||
    manifest.outputs?.storyMp4?.url !== "/assets/video/lalo-story.mp4" ||
    manifest.outputs?.storyFrames?.count !== EXPECTED_FRAME_COUNT ||
    manifest.outputs?.storyFrames?.fps !== 24 ||
    manifest.outputs?.storyFrames?.totalBytes !== generated.frameBytes ||
    manifest.encoding?.storyFrames?.quality !== 80 ||
    manifest.encoding?.storyWebm?.crf !== 30 ||
    manifest.encoding?.laloMasterMp3?.bitrate !== "320k" ||
    typeof manifest.encoders?.ffmpeg !== "string" ||
    typeof manifest.encoders?.cwebp !== "string"
  ) {
    fail("Staged media manifest does not contain the required provenance metadata.");
  }

  return manifestStat;
}

async function publishOutputs(staged, stagingDirectory) {
  const backupDirectory = join(stagingDirectory, "backups");
  await mkdir(backupDirectory, { recursive: true });
  const targets = [
    { key: "mp4", live: liveOutputs.mp4, staged: staged.mp4, directory: false },
    { key: "webm", live: liveOutputs.webm, staged: staged.webm, directory: false },
    { key: "poster", live: liveOutputs.poster, staged: staged.poster, directory: false },
    { key: "audio", live: liveOutputs.audio, staged: staged.audio, directory: false },
    { key: "frames", live: productionFramesDirectory, staged: staged.frames, directory: true },
    { key: "manifest", live: liveOutputs.manifest, staged: staged.manifest, directory: false },
  ];
  const promoted = [];

  try {
    for (const target of targets) {
      const backup = join(backupDirectory, target.key);
      const hadLiveOutput = await exists(target.live);
      if (hadLiveOutput) {
        await rename(target.live, backup);
      }

      try {
        await rename(target.staged, target.live);
      } catch (error) {
        if (hadLiveOutput) {
          await rename(backup, target.live);
        }
        throw error;
      }

      promoted.push({ ...target, backup, hadLiveOutput });
    }
  } catch (error) {
    for (const target of promoted.reverse()) {
      await rm(
        target.live,
        target.directory ? { recursive: true, force: true } : { force: true },
      );
      if (target.hadLiveOutput) {
        await rename(target.backup, target.live);
      }
    }
    throw error;
  }
}

async function main() {
  let lockHandle;
  let hasLock = false;
  let stagingDirectory;

  await Promise.all([access(storySource), access(audioSource)]);
  await Promise.all([
    mkdir(videoDirectory, { recursive: true }),
    mkdir(audioDirectory, { recursive: true }),
    mkdir(framesDirectory, { recursive: true }),
  ]);

  try {
    try {
      lockHandle = await open(lockPath, "wx");
      hasLock = true;
      await lockHandle.writeFile(`${process.pid}\n${new Date().toISOString()}\n`);
    } catch (error) {
      if (error.code === "EEXIST") {
        fail(`Media preparation is already running; lock exists at ${lockPath}.`);
      }
      throw error;
    }

    const [storyHash, audioHash] = await Promise.all([hashFile(storySource), hashFile(audioSource)]);
    console.log(`Story source: ${storySource}`);
    console.log(`Story source SHA-256: ${storyHash}`);
    console.log(`Audio source: ${audioSource}`);
    console.log(`Audio source SHA-256: ${audioHash}`);
    validateSourceHashes(storyHash, audioHash);

    const [{ command: cwebp, version: cwebpVersion }, ffmpegVersion] = await Promise.all([
      resolveCwebp(),
      capture("ffmpeg", ["-version"]),
    ]);
    console.log(`ffmpeg version output:\n${ffmpegVersion.trim()}`);
    console.log(`cwebp executable: ${cwebp}`);
    console.log(`cwebp version output:\n${cwebpVersion.trim()}`);
    const encoderVersions = {
      ffmpeg: ffmpegVersion.trim().split(/\r?\n/)[0],
      cwebp: cwebpVersion.trim(),
    };

    stagingDirectory = await mkdtemp(join(framesDirectory, ".lalo-media-stage-"));
    const staged = {
      mp4: join(stagingDirectory, "video/lalo-story.mp4"),
      webm: join(stagingDirectory, "video/lalo-story.webm"),
      poster: join(stagingDirectory, "video/lalo-story-poster.jpg"),
      audio: join(stagingDirectory, "audio/lalo-master-4.mp3"),
      frames: join(stagingDirectory, "frames/lalo-story"),
      png: join(stagingDirectory, "png"),
      manifest: join(stagingDirectory, "media-manifest.json"),
    };

    await Promise.all([
      mkdir(dirname(staged.mp4), { recursive: true }),
      mkdir(dirname(staged.audio), { recursive: true }),
      mkdir(staged.frames, { recursive: true }),
      mkdir(staged.png, { recursive: true }),
    ]);

    console.log("Staging byte-for-byte MP4 fallback copy...");
    await copyFile(storySource, staged.mp4);

    console.log("Encoding staged VP9 fallback video...");
    await run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "warning",
      "-stats",
      "-y",
      "-i",
      storySource,
      "-map",
      "0:v:0",
      "-an",
      "-c:v",
      "libvpx-vp9",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "30",
      "-b:v",
      "0",
      "-deadline",
      "good",
      "-cpu-used",
      "2",
      "-row-mt",
      "1",
      "-threads",
      String(Math.min(8, Math.max(1, cpus().length))),
      "-tile-columns",
      "2",
      staged.webm,
    ]);

    console.log("Generating staged poster and PNG frame set...");
    await run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "warning",
      "-stats",
      "-y",
      "-i",
      storySource,
      "-map",
      "0:v:0",
      "-frames:v",
      "1",
      "-update",
      "1",
      "-q:v",
      "2",
      staged.poster,
    ]);
    await run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "warning",
      "-stats",
      "-y",
      "-i",
      storySource,
      "-map",
      "0:v:0",
      "-vf",
      "fps=24",
      "-start_number",
      "0",
      join(staged.png, "frame-%04d.png"),
    ]);

    const pngFiles = (await readdir(staged.png))
      .filter((file) => /^frame-\d{4}\.png$/.test(file))
      .sort();
    console.log(`Converting ${pngFiles.length} staged frames with cwebp q80...`);
    await convertFrames(cwebp, pngFiles, staged.png, staged.frames);
    await rm(staged.png, { recursive: true, force: true });

    console.log("Encoding staged audio...");
    await run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "warning",
      "-stats",
      "-y",
      "-i",
      audioSource,
      "-map",
      "0:a:0",
      "-vn",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "320k",
      staged.audio,
    ]);

    const sourceProbe = await probe(storySource);
    const generated = await validateOutputs(staged, videoStream(sourceProbe, "Source MP4"), storyHash);
    await writeFile(
      staged.manifest,
      `${JSON.stringify(createManifest(generated, encoderVersions), null, 2)}\n`,
      "utf8",
    );
    await validateManifest(staged.manifest, generated);
    console.log("Validated all staged outputs; publishing media set...");
    await publishOutputs(staged, stagingDirectory);

    const frameDelta = generated.frameBytes - CHECKED_FRAME_BASELINE_BYTES;
    const deltaPrefix = frameDelta >= 0 ? "+" : "-";
    console.log(`Generated frames: ${generated.frameFiles.length} (${megabytes(generated.frameBytes)})`);
    console.log(
      `Frame delta vs checked baseline ${CHECKED_FRAME_BASELINE_BYTES.toLocaleString("en-US")} bytes: ${deltaPrefix}${megabytes(Math.abs(frameDelta))} (${frameDelta >= 0 ? "+" : ""}${frameDelta.toLocaleString("en-US")} bytes)`,
    );
    console.log(`Video MP4: ${megabytes(generated.mp4.size)} (SHA-256 ${generated.copiedStoryHash})`);
    console.log(`Video WebM: ${megabytes(generated.webm.size)}`);
    console.log(`Poster JPG: ${megabytes(generated.poster.size)}`);
    console.log(`Audio MP3: ${megabytes(generated.audio.size)}`);
  } finally {
    if (stagingDirectory) {
      await rm(stagingDirectory, { recursive: true, force: true });
    }
    if (lockHandle) {
      await lockHandle.close();
    }
    if (hasLock) {
      await rm(lockPath, { force: true });
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
