// Smart Client + Server Content Moderation (Blocks Profanity, Toxicity, Negative Wishes, & Spam)

const BANNED_TERMS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'pussy', 'cunt', 'whore', 'slut',
  'faggot', 'retard', 'nigger', 'nigga', 'crap', 'damn you', 'go to hell', 'kill yourself',
  'kys', 'die', 'hate you', 'stupid', 'idiot', 'moron', 'loser', 'ugly', 'trash', 'sucks',
  'worst campus', 'scam', 'bullshit', 'motherfucker', 'wtf', 'stfu', 'porn', 'sex',
  'nude', 'drugs', 'suicide', 'bomb', 'terror', 'attack', 'murder', 'rape', 'harass', 'bully',
  'huththa', 'pakaya', 'ponnaya', 'balla', 'wesige', 'kariya', 'paka',
];

const NEGATIVE_SENTIMENT_WORDS = [
  'hate', 'horrible', 'terrible', 'awful', 'worst', 'pathetic', 'disgusting',
  'shut up', 'fail', 'curse', 'ruin', 'miserable', 'annoying', 'garbage', 'useless',
];

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/3/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/0/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/7/g, 't')
    .replace(/(.)\1{2,}/g, '$1$1');
}

export function moderateSubmission({ studentName = '', note = '', initials = '' }) {
  const fields = [
    { label: 'name', value: studentName },
    { label: 'note', value: note },
    { label: 'monogram', value: initials },
  ];

  for (const field of fields) {
    if (!field.value || !field.value.trim()) continue;
    const raw = field.value.toLowerCase();
    const norm = normalizeText(field.value);

    // Block links / spam
    if (/https?:\/\/|www\.|\.com|\.xyz|t\.me|telegram/i.test(raw)) {
      return {
        safe: false,
        severity: 'block',
        reason: `Links are not permitted in your ${field.label}.`,
      };
    }

    // Block explicit profanity / abusive language
    for (const term of BANNED_TERMS) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = term.includes(' ')
        ? new RegExp(escaped, 'i')
        : new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(norm) || regex.test(raw)) {
        return {
          safe: false,
          severity: 'block',
          reason: `Please keep your ${field.label} warm, respectful, and festive.`,
        };
      }
    }

    // Score negative sentiment (blocks clearly hostile/negative messages)
    let negHits = 0;
    for (const word of NEGATIVE_SENTIMENT_WORDS) {
      const regex = new RegExp(`\\b${word}\\b`, 'i');
      if (regex.test(norm)) negHits++;
    }
    if (negHits >= 1 && field.label === 'note') {
      return {
        safe: false,
        severity: 'block',
        reason: 'Your message sounded negative — please share a warm holiday note instead.',
      };
    }
  }

  return { safe: true, severity: 'ok', reason: '' };
}

// Used inside Admin Panel to flag potentially negative or suspicious existing ornaments
export function scoreOrnamentRisk(ornament) {
  const check = moderateSubmission({
    studentName: ornament.studentName,
    note: ornament.note,
    initials: ornament.config?.initials,
  });
  return check;
}
