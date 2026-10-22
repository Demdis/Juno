# Source recordings

| ID  | Original supplied filename             | Duration     | Transcript                                                   |
| --- | -------------------------------------- | ------------ | ------------------------------------------------------------ |
| R1  | `CleanShot 2026-10-17 at 18.28.55.mp4` | 01:08:52.580 | [Readable](recording-1.md) · [Original SRT](recording-1.srt) |
| R2  | `CleanShot 2026-10-17 at 19.52.46.mp4` | 00:43:13.927 | [Readable](recording-2.md) · [Original SRT](recording-2.srt) |

The supplied transcripts have the same original basename as their respective video. Original files
remain on the supplying user's Desktop. Repository-local videos are hard links at
`../media/recording-1.mp4` and `../media/recording-2.mp4`, ignored by Git to avoid adding 6.6 GB of
recordings. Treat these videos as read-only: changing a hard-linked file also changes the original.
If moving this handoff to another machine, supply the two videos separately at those paths. Transcripts,
tickets, and selected evidence frames are intended to travel with the repository. The recordings and
screenshots contain real organization/user information and desktop context; keep this bundle within
the authorized project audience rather than publishing it as a public demo.

All ticket timestamps are **elapsed offsets within R1 or R2**, not wall-clock times. Cue links resolve
to stable HTML anchors in the readable transcripts; the exact supplied cue IDs and timestamps are
retained. Transcription errors, mixed-language speech, and punctuation are not silently corrected.
Ticket descriptions are English editorial summaries, not verbatim translations.

Open [the local viewer](../watch.html) in a browser, or open an MP4 in your preferred video player and
seek to the stated timestamp. Links like `watch.html?recording=2&t=600` select R2 at ten minutes.
These relative local video/HTML links are not expected to play on a hosted Git repository.

## Transcript integrity

SHA-256 of the unchanged supplied SRT files:

```text
0657a2e120b15c91150f5fd259b9e311dd619a6f9cc140baf439eb660bfa0d48  recording-1.srt
10585602b05044ba97f7d9866f3732ac2e1115555e31cf8a4701923ecba903b6  recording-2.srt
```

Readable Markdown is generated from all 1,321 R1 cues and all 741 R2 cues. Only subtitle line wrapping
is normalized. Full transcript review and sampled visual inspection are distinct: the ticket evidence
must not be interpreted as frame-by-frame viewing of the entire recordings or reproduction against
the current application.
