# LegalConsult redesign: what to use besides Recraft (2026-11-06)

Budget: $10 Recraft API + $10 other. Prices checked 2026-11-06 unless marked.

## Recommendation

**Do not buy video. Most of this redesign is code plus his own files.**

| Money | Use | Buys |
|---|---|---|
| $0 first | The 120 Recraft subscription credits, still unused (HANDOFF §3) | Try here before paying |
| $10 Recraft API | Vector tests, and raster marble tests if needed | About 125 V4.1 vectors, or about 285 V4.1 rasters, or a mix |
| About $5 image gen | Gemini Nano Banana 2 at 1K, marble slabs only | About 74 images |
| About $5 held back | Retries, or a second marble pass once he sees the first | |

Marble is the only asset that truly needs generation. He said "marble is very low quality" (2026-11-05). Everything else below is cheaper and better in code.

If he still wants to see a video, test it free on his Windows RTX with Wan 2.2 5B before paying anyone.

## Per asset

| Asset | Best route | Generated? | Why |
|---|---|---|---|
| Lava lamp in corridor | Code: the previous SVG goo version he asked for | No | Already exists, weighs kilobytes. Stays symmetric with its tube, which was his 11-05 complaint. Video cannot guarantee that |
| Glass over lava | Code: his PSD as a local texture or displacement map over live lava (SVG filter or WebGL) | No | Glass must refract moving lava. A baked video cannot react, and the PSD is already his material. No upload needed |
| Marble | Generated stills, text prompt only, as WebP/AVIF; or a local upscale of his cut-outs | **Yes** | His stated quality problem. Stills cost bytes once and do not loop |
| Cloud page | Code: the old cloud version he asked for | No | His rule is "pure color vector". A Recraft vector is the backup only if the code edge fails |
| Lava-to-cloud transition | Code: old transition, scroll-linked | No | Scroll-linked motion needs to run at any speed, in both directions, and video scrubbing does this badly |
| Phone weight | Code wins | | My estimate, not measured: a 6s 720p loop is about 1 to 3 MB; the code version is tens of KB |
| Reduced motion | Code wins | | Code can freeze on a clean frame. Video needs a separate poster |

## Prices

**Recraft API** ($1 = 1,000 units; units do not expire, non-refundable)
- V4.1 raster $0.035 · V4.1 vector $0.08 · V4.1 Pro vector $0.30 · V4 Styles vector $0.05
- V4.1 Flash raster $0.007
- Image-to-image, inpaint: $0.04 raster, $0.08 vector (V3)
- Vectorize $0.01 · remove background $0.01 · crisp upscale $0.004 · creative upscale $0.25

**Image gen**
- Gemini Nano Banana 2: $0.067 at 1K, $0.101 at 2K (official page)
- Nano Banana 2.1: $0.0336 at 1K, $0.0504 at 2K (official page)
- Nano Banana Pro: $0.134 at 1K/2K (official page)
- Ideogram 4.0: $0.03 to $0.10 (aggregator, unverified)
- GPT Image 2: token-priced, $0.006 low quality at 1024 (aggregator, unverified)
- FLUX.2: per megapixel; no figure found

**Video** (mostly aggregators, sources conflict, verify before paying)
- Kling 2.5 Turbo Pro on fal: about $0.07/s, so $10 is about 140s, or about 28 five-second clips before retries
- Wan 2.2 A14B on fal: about $0.10/s
- Runway Gen-4.5: about $0.12/s
- **Veo 3.1 is gone from the Gemini API**: shut down 2026-10-22 per Google's page, which points to Gemini Omni Flash (3 to 15s, native audio). The cheap $0.03/s figures in blogs are out of date there. Omni price not found
- Sora 2 API: reported removed 2026-09-24
- Loops: no source confirmed that equal first and last frames give a seamless loop on any model. It needs testing

**Local, free**
- Wan 2.2 5B fits 8GB VRAM with offloading (official Comfy docs); his Windows setup ran it per memory. One guide reports about 3 minutes for 480x480, 5s
- First-last-frame is documented for 14B, not 5B, so a clean loop on his card is unconfirmed
- SDXL on Windows or a local upscaler can lift his marble cut-outs with no upload. Not tested for this
- Memory on the hardware is 70+ days old; confirm the PC is still set up

## Privacy: what leaves the Mac

| Option | Upload of his files? | Terms |
|---|---|---|
| Recraft text-to-vector or text-to-image | No, prompt only | API: inputs and outputs "never used for model training", "not stored" (official doc) |
| Recraft vectorize, image-to-image, upscale | **Yes, needs his yes** | Same API terms. The docs give no retention period |
| Recraft MCP / web account | Same if a file is sent | Web product: training opt-out depends on plan, Free has none. Which terms cover the MCP is not confirmed; check before sending anything but text |
| Gemini paid tier, text only | No | Not used to improve products; logged for a limited, unstated time |
| fal.ai | Only if image input used | Stores inputs and outputs by default; `X-Fal-Store-IO: 0` turns that off. No training statement found |
| Local Windows / code | No | Nothing leaves his machines |

Not verified: whether Gemini API paid billing works from Moldova. The terms mention regions but the list was not read. fal or Recraft raster are the fallback.

The Recraft token saved at `~/.config/recraft/token` was pasted in chat; rotate it before adding $10 (HANDOFF §3).

## Sources (read 2026-11-06)

- Recraft API pricing: https://www.recraft.ai/docs/api-reference/pricing
- Recraft data use: https://www.recraft.ai/docs/trust-and-security/data-use-and-model-training.md
- Gemini pricing: https://aistudio.google.com/docs/pricing
- Gemini video (Veo shutdown): https://aistudio.google.com/docs/video
- Gemini terms: https://aistudio.google.com/docs/terms
- fal payloads and retention: https://fal.ai/docs/documentation/model-apis/inference/payloads.md
- fal image-to-video catalogue: https://fal.ai/explore/image-to-video-apis
- ComfyUI Wan docs: https://docs.comfy.org/tutorials/video/wan
- Image price aggregator: https://www.cometapi.com/ai-image-api-pricing/
- Video price aggregators: https://www.cometapi.com/ai-video-api-pricing/ · https://apiframe.ai/blog/ai-video-api-pricing-2026 · https://www.atlascloud.ai/blog/cheapest-ai-video-generation-api-2026
- Local memory: forge_two_machines.md, revive_pipeline.md, comfy_cloud_heart_crow.md
