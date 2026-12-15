export interface AdCopyRequest {
  topicOrUrl: string;
  platform: string;
  objective: string;
  tone?: string;
  language?: string;
}

export interface AdCopyResponse {
  headline: string;
  primaryText: string;
  callToAction: string;
  hashtags: string[];
  source: 'gemini' | 'template';
}

function buildFallbackAdCopy(req: AdCopyRequest): AdCopyResponse {
  const cleanTopic = req.topicOrUrl.trim();
  const isBangla = req.language === 'Bengali' || req.language === 'Bilingual';
  const isJob = req.objective.toLowerCase().includes('lead') || req.objective.toLowerCase().includes('job');
  const isUrgent = req.tone === 'Urgent / Offer';

  const cta = req.objective.includes('Messages')
    ? 'Send Message Now'
    : req.objective.includes('Video')
      ? 'Watch Full Video'
      : isJob
        ? 'Apply Now'
        : 'Learn More';

  const headline = isBangla
    ? isUrgent
      ? `সীমিত সময়ের অফার! ${cleanTopic.slice(0, 48)}`
      : `আপনার পছন্দের সেরা সমাধান — ${cleanTopic.slice(0, 45)}`
    : isUrgent
      ? `Limited-Time Spotlight: ${cleanTopic.slice(0, 50)}`
      : isJob
        ? `Hiring / Opportunity Alert: ${cleanTopic.slice(0, 46)}`
        : `Discover What Makes ${cleanTopic.slice(0, 42)} Stand Out`;

  const primaryText = isBangla
    ? [
        `🔥 ${cleanTopic} নিয়ে খুঁজছেন সেরা সার্ভিস বা আপডেট?`,
        isJob
          ? 'যোগ্য প্রার্থীদের জন্য দ্রুত আবেদন ও বিস্তারিত তথ্যের সুযোগ থাকছে এখনই।'
          : 'সঠিক অডিয়েন্সের কাছে আপনার পোস্ট পৌঁছে দিতে এখনই আমাদের সাথে যুক্ত হোন।',
        `👉 বিস্তারিত জানতে এখনই "${cta}" বাটনে ক্লিক করুন অথবা ইনবক্স করুন!`,
      ].join('\n\n')
    : [
        `🚀 Looking for high-impact results around ${cleanTopic}?`,
        isJob
          ? 'We are connecting the right talent and verified applicants directly to this opportunity. Check eligibility and apply in seconds.'
          : `Built for ${req.platform} audiences focused on ${req.objective}. Tap below to explore full details and connect directly.`,
        `👉 Click "${cta}" today to get started immediately!`,
      ].join('\n\n');

  const platformTag = `#${req.platform.replace(/[^a-zA-Z0-9]/g, '')}`;
  const hashtags = [
    platformTag,
    isJob ? '#JobOpportunity' : '#TrendingNow',
    '#DigitalMarketing',
    '#BoostCampaign',
    '#AMBoostService',
    req.language === 'Bengali' || req.language === 'Bilingual' ? '#Bangladesh' : '#TargetedAds',
  ];

  return {
    headline,
    primaryText,
    callToAction: cta,
    hashtags,
    source: 'template',
  };
}

export async function generateAiAdCopy(req: AdCopyRequest): Promise<AdCopyResponse> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    return buildFallbackAdCopy(req);
  }

  try {
    const prompt = [
      `Write high-converting social media ad copy for ${req.platform}.`,
      `Topic or URL: ${req.topicOrUrl}`,
      `Campaign Objective: ${req.objective}`,
      `Tone: ${req.tone || 'Engaging'}`,
      `Language: ${req.language || 'English'}`,
      `Respond strictly as JSON with keys: headline (string), primaryText (string), callToAction (string), hashtags (array of 5-7 hashtag strings starting with #).`,
    ].join('\n');

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) {
      return buildFallbackAdCopy(req);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return buildFallbackAdCopy(req);
    }

    const parsed = JSON.parse(rawText) as Partial<AdCopyResponse>;
    if (!parsed.headline || !parsed.primaryText) {
      return buildFallbackAdCopy(req);
    }

    return {
      headline: String(parsed.headline),
      primaryText: String(parsed.primaryText),
      callToAction: String(parsed.callToAction || 'Learn More'),
      hashtags: Array.isArray(parsed.hashtags)
        ? parsed.hashtags.map((h) => String(h)).slice(0, 8)
        : ['#DigitalMarketing', '#BoostCampaign'],
      source: 'gemini',
    };
  } catch {
    return buildFallbackAdCopy(req);
  }
}
