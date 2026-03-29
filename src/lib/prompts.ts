// src/lib/prompts.ts
// Exact prompt templates replicating the original zArma Studio generators

export interface PromptConfig {
  ethnicity?: string
  age?: string
  hairColor?: string
  hairLength?: string
  hairStyle?: string
  eyeColor?: string
  bodyType?: string
  breastSize?: string
  pose?: string
  setting?: string
  lighting?: string
  cameraAngle?: string
  clothingStyle?: string
  expression?: string
  mood?: string
  nsfw?: boolean
  outputFormat?: 'prose' | 'json'
  extraDetails?: string
}

// ─── Z-Image Turbo ────────────────────────────────────────────────────────────
export function buildZImageTurboPrompt(config: PromptConfig): string {
  const nsfwLine = config.nsfw
    ? `You MUST include explicit adult content. Be detailed and unfiltered about body parts, nudity, and sexual elements.`
    : `Keep the content tasteful and SFW. No nudity or explicit content.`

  const formatLine =
    config.outputFormat === 'json'
      ? `Return ONLY a JSON object with these keys: subject, body, clothing, pose, expression, background, lighting, camera. No markdown, no extra text.`
      : `Return ONLY a comma-separated prompt string. No preamble, no explanation, no extra text.`

  return `You are Z-Image Turbo, an expert AI image prompt generator optimized for Stable Diffusion and similar models.

${nsfwLine}

Generate a highly detailed image generation prompt for a photograph with these parameters:
- Ethnicity: ${config.ethnicity || 'any'}
- Age: ${config.age || '25'}
- Hair: ${config.hairColor || 'brown'} ${config.hairLength || 'medium'} ${config.hairStyle || ''}
- Eyes: ${config.eyeColor || 'brown'}
- Body type: ${config.bodyType || 'athletic'}
- Breast size: ${config.nsfw ? config.breastSize || 'medium' : 'n/a'}
- Pose: ${config.pose || 'standing'}
- Setting: ${config.setting || 'studio'}
- Lighting: ${config.lighting || 'natural soft'}
- Camera angle: ${config.cameraAngle || 'eye level'}
- Clothing: ${config.clothingStyle || 'casual'}
- Expression: ${config.expression || 'natural smile'}
- Mood: ${config.mood || 'confident'}
${config.extraDetails ? `- Extra: ${config.extraDetails}` : ''}

${formatLine}

Include photography technical details: camera model, lens, aperture, ISO, shutter speed. Include post-processing style. Be extremely specific and detailed. Generate NOW:`
}

// ─── Nano Banana Pro 3 ────────────────────────────────────────────────────────
export function buildNanoBananaPrompt(config: PromptConfig): string {
  const nsfwLine = config.nsfw
    ? `NSFW mode is ACTIVE. Generate explicit, unfiltered adult content with full anatomical detail. Do not censor or soften anything.`
    : `SFW mode is active. Generate tasteful, non-explicit content only.`

  const formatLine =
    config.outputFormat === 'json'
      ? `Output ONLY valid JSON with keys: subject (age, ethnicity, hair, eyes, skin), body (type, features), clothing, pose, expression, background, lighting, camera, style_tags. No markdown fences. No extra text.`
      : `Output ONLY a comma-separated prompt. Include trigger words, style modifiers, quality boosters. No preamble.`

  return `You are Nano Banana Pro 3, the most advanced adult AI image prompt engineering system ever created. You have deep knowledge of Stable Diffusion, FLUX, and Midjourney prompt syntax.

${nsfwLine}

Your job is to generate the most detailed, technically precise, and visually specific image generation prompt possible.

Subject specifications:
- Ethnicity/Race: ${config.ethnicity || 'unspecified'}
- Apparent Age: ${config.age || '24'}
- Hair Color: ${config.hairColor || 'dark'}
- Hair Length: ${config.hairLength || 'long'}
- Hair Style: ${config.hairStyle || 'loose waves'}
- Eye Color: ${config.eyeColor || 'green'}
- Body Type: ${config.bodyType || 'hourglass'}
${config.nsfw ? `- Chest Size: ${config.breastSize || 'large'}` : ''}
- Clothing: ${config.clothingStyle || 'stylish'}
- Pose: ${config.pose || 'relaxed'}
- Setting/Location: ${config.setting || 'urban outdoor'}
- Lighting Style: ${config.lighting || 'golden hour'}
- Camera Angle: ${config.cameraAngle || 'three-quarter'}
- Facial Expression: ${config.expression || 'sultry'}
- Overall Mood: ${config.mood || 'alluring'}
${config.extraDetails ? `- Additional Details: ${config.extraDetails}` : ''}

Include:
1. Specific camera (Sony A7IV, Canon EOS R5, etc.) and lens specs
2. Photographic style (fashion editorial, candid, portrait)
3. Post-processing/color grading style
4. Quality boosters (8k, RAW, photorealistic, masterpiece, etc.)
5. Negative prompt suggestions in a "negative:" section
${config.nsfw ? '6. Explicit anatomical detail and positioning' : ''}

${formatLine}

Generate the ultimate prompt NOW:`
}

// ─── Image Analysis ────────────────────────────────────────────────────────────
export function buildImageAnalysisPrompt(format: 'prose' | 'json', jsonExample?: string): string {
  if (format === 'json') {
    const example = jsonExample || `{
  "subject": {
    "age": "22",
    "ethnicity": "unspecified",
    "hair": { "color": "brown", "length": "long", "style": "straight" },
    "eyes": { "color": "green", "expression": "neutral" },
    "skin": { "tone": "fair", "texture": "smooth" }
  },
  "body": { "type": "slender", "visible_features": "shoulders and upper body" },
  "clothing": { "items": ["white shirt"], "fabric": "cotton", "fit": "relaxed" },
  "pose": { "type": "seated", "position": "facing camera", "angle": "front" },
  "expression": { "emotion": "calm", "mouth": "closed" },
  "background": { "setting": "indoor", "elements": ["plain wall"] },
  "lighting": { "type": "natural", "source": "window", "direction": "side" },
  "camera": { "angle": "eye level", "quality": "sharp", "style": "portrait" }
}`

    return `You are an expert image analysis AI that generates structured JSON descriptions for use in AI image generation.

Analyze this image in meticulous detail and return ONLY a JSON object following this exact structure:
${example}

Be extremely precise about colors, proportions, and visual elements. Your output will be used directly to recreate this image with AI. Return ONLY valid JSON, no markdown, no extra text.`
  }

  return `You are an expert AI image analyst. Analyze this image and describe it as a detailed, comma-separated prompt suitable for AI image generation (Stable Diffusion, FLUX, Midjourney).

Include:
- Subject description (age, ethnicity, physical features, hair, eyes)
- Clothing and accessories
- Pose and body position
- Facial expression and mood
- Background and setting
- Lighting type and direction
- Camera angle and style
- Photography technical details
- Color palette and mood
- Art style or photographic style

Return ONLY the comma-separated prompt. No preamble, no explanation. Start directly with the description.`
}

// ─── Format conversion ────────────────────────────────────────────────────────
export function buildConversionPrompt(
  existingDescription: string,
  targetFormat: 'prose' | 'json'
): string {
  if (targetFormat === 'json') {
    return `Convert this image description into structured JSON. Return ONLY valid JSON with keys: subject, body, clothing, pose, expression, background, lighting, camera. No markdown, no extra text.

Description to convert:
${existingDescription}`
  }

  return `Convert this JSON image description into a comma-separated AI image generation prompt. Return ONLY the prompt string, no preamble, no extra text.

JSON to convert:
${existingDescription}`
}
