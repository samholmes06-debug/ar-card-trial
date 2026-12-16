# Odeli (AR card trial)

A free trial of the AR greeting card idea. Open the page in Chrome on an Android phone, pick or film a video of a person, choose an occasion, scene and props, then tap the floor to place them life-size in your room.

The person is cut out of the background on the phone itself (MediaPipe), so the video is never uploaded.

Uses three.js (MIT) and MediaPipe Tasks Vision (Apache 2.0), copied into `vendor/`.

## dottio prototype (v74)

Brings the trial in line with the dottio plan:

- **Automatic sizing.** The app measures the gap between the pupils in 10 frames and works out real height from it (`size.js`, tested in `tests/size.test.mjs`). Works on any phone, as it only needs the video. If one person comes out shorter than a standing adult, it asks once: "Is this a child?" The height slider stays as a backup. `?autosize=0` turns it off.
- **Realistic AR only.** No scenes, props, confetti or mascots in the room, and the envelope appears on the floor without falling or glowing. `?fx=1` brings the old extras back for comparison.

Run the tests with `node tests/size.test.mjs` and `node tests/room.test.mjs`.
