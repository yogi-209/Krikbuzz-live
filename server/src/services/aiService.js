let unavailableUntil = 0;
let unavailableReason = '';
let inFlightRequest = null;

function deterministicAbuseCheck(text) {
  const normalized = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[._*~`|]/g, '')
    .replace(/[0]/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/[3]/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[7]/g, 't');

  const terms = [
    'abuse','idiot','stupid','dumb','moron','retard','hate','kill you','die',
    'spam','spammer','motherfucker','fucker','fuck','bitch','whore','slut',
    'bastard','asshole','cunt','dick','piss off','son of a',
    'madarchod','bhenchod','behenchod','bhosdike','bsdk','chutiya','chutya',
    'gandu','harami','randi','kutta','kutiya','kamina','bakchod','lodu',
    'lauda','lund','gaand','gaandu','bhosdi','maa ki','ma ki','teri maa',
    'mc','bc',
    'भोसड़ी','भड़वा','भड़वे','चूतिया','चुतीया','मादरचोद','बहनचोद','हरामी','रंडी',
    'कमीना','कुत्ता','कुतिया','गांड','लंड','लौड़ा',
    'అవలక్షణ','పిచ్చివాడు','ముండ','గాడిద','చేప',
    'நாய்','கம்மா','பொட்ட','தேவிடியா','ஓசி','சுன்னி','புண்ட',
    'ಕಾಮಿ','ನಾಡ','ಕುರಿ','ಲಂಡ','ಚೂತಿ','ಹಂದಿ',
    'കുന്ത','പെണ്ണ','പന്നി','കെട്ട','മാക്ര','മുണ്ഡ','നಾಯಿ',
    'চুদ','বোকাচোদ','হারামি','কুত্তা','কুত্তি','মাদারচোদ','বেহেনচোদ','ষান্ড',
    'بھوسڑی','چوتیا','مادھرچود','بہنچود','حرامی','رندی','کمینہ','کتے','گاند',
  ];

  if (terms.some((term) => normalized.includes(term))) return true;
  if (/[\u0900-\u097f]/.test(normalized) && /(chod|bhos|gand|randi|harami|chuti)/i.test(normalized)) return true;
  return false;
}

function getGeminiUrl() {
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function generate(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || Date.now() < unavailableUntil) return null;
  if (inFlightRequest) return inFlightRequest;

  inFlightRequest = (async () => {
    const response = await fetch(`${getGeminiUrl()}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 180 },
      }),
    });
    if (!response.ok) {
      const details = await response.text();
      if ([429, 503].includes(response.status)) {
        unavailableUntil = Date.now() + (response.status === 503 ? 5 * 60 * 1000 : 30 * 60 * 1000);
        unavailableReason = response.status === 503 ? 'Gemini is temporarily overloaded' : 'Gemini quota is temporarily exhausted';
      }
      throw new Error(`Gemini request failed (${response.status})`);
    }
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim() || null;
  })();

  try {
    return await inFlightRequest;
  } finally {
    inFlightRequest = null;
  }
}

export async function generateBallCommentary(ball) {
  const prompt = [
    'Write exactly one concise cricket commentary sentence.',
    'Use only the following delivery facts. Never invent a player, score, wicket, or shot.',
    JSON.stringify({
      innings: ball.innings,
      over: ball.over,
      ball: ball.ball,
      batter: ball.batter,
      bowler: ball.bowler,
      runs: ball.runs,
      wicket: ball.wicket,
    }),
  ].join('\n');

  try {
    return await generate(prompt);
  } catch (error) {
    console.error(error.message);
    return null;
  }
}

export async function moderateChat(text) {
  if (deterministicAbuseCheck(text)) return true;
  return deterministicAbuseCheck(text);
}

export async function answerMatchQuestion(question, storedContext) {
  const prompt = [
    'Answer the cricket question using only this JSON stored match data.',
    'Do not estimate or invent any number, player, result, or statistic.',
    'If the JSON cannot answer it, say exactly: "I do not have enough verified match data to answer that."',
    `Question: ${JSON.stringify(question)}`,
    `Stored data: ${JSON.stringify(storedContext)}`,
  ].join('\n');

  try {
    return await generate(prompt);
  } catch (error) {
    console.error(error.message);
    return null;
  }
}
