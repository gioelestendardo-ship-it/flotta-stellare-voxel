# Flotta Stellare Voxel — "The Fleet Above"

A 74 s voxel space film drawn by a hand-written WebGL2 renderer. No libraries, no video model, no external 3D assets.

- [prompt.md](./prompt.md): the production brief that started the build (in Italian). It is not a one-shot: the film went through several rounds of feedback, and some targets in the brief changed along the way (for example the final video is 24 fps).
- [generations/](./generations): model and harness metadata.
- [source/motore/](./source/motore): engine, models and camera direction.

## Run (Windows, Node.js and Microsoft Edge)

From `source/motore`:

    node film.mjs prova 25      # one test frame, written to ../anteprima/prove
    node render.mjs             # all 1080p frames (takes hours on a laptop)
    node monta.mjs trailer      # joins frames and music into an MP4

## Music and references

The soundtrack and the reference photos are **not included** (third-party rights). To assemble the video, put your own `.mp3` in a `Musica` folder next to `source/` and adjust `INIZIO_BRANO` in `regia.js`. Files mentioned in the brief that are not here are local working material.

This is an independent fan work, not affiliated with SpaceX, Tesla or any film studio.
