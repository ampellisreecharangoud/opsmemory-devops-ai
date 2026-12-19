import type { RedactionSummary } from './types.ts';

interface RedactionRule {
  category: string;
  pattern: RegExp;
  replacement: string;
}

const REDACTION_RULES: RedactionRule[] = [
  {
    category: 'Private key block',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    replacement: '[REDACTED_PRIVATE_KEY]',
  },
  {
    category: 'Database connection URL',
    pattern: /\b(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^:\s/]+:[^@\s]+@[^\s'"]+/gi,
    replacement: '$1://[REDACTED_CREDENTIALS]@[REDACTED_HOST]',
  },
  {
    category: 'Bearer / Authorization token',
    pattern: /\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]{12,}=*/gi,
    replacement: '$1 [REDACTED_TOKEN]',
  },
  {
    category: 'API key / access token',
    pattern: /\b(sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z\-_]{20,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|xox[baprs]-[A-Za-z0-9-]{12,}|AKIA[0-9A-Z]{16}|gsk_[A-Za-z0-9]{20,}|hsk_[A-Za-z0-9_-]{12,})\b/g,
    replacement: '[REDACTED_API_KEY]',
  },
  {
    category: 'Secret / password assignment',
    pattern: /\b(password|passwd|pwd|api[_-]?key|secret|access[_-]?token|auth[_-]?token|client[_-]?secret)\s*([=:])\s*(['"]?)([^\s'",;}{]{4,})\3/gi,
    replacement: '$1$2$3[REDACTED_SECRET]$3',
  },
  {
    category: 'Email address',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED_EMAIL]',
  },
];

export function redactSensitiveText(input: string): { text: string; summary: RedactionSummary } {
  if (!input) {
    return { text: '', summary: { count: 0, categories: [] } };
  }

  let text = input;
  let count = 0;
  const categories = new Set<string>();

  for (const rule of REDACTION_RULES) {
    const matches = text.match(rule.pattern);
    if (matches && matches.length > 0) {
      count += matches.length;
      categories.add(rule.category);
      text = text.replace(rule.pattern, rule.replacement);
    }
  }

  return {
    text,
    summary: {
      count,
      categories: Array.from(categories),
    },
  };
}

export function redactIncidentFields(fields: {
  title: string;
  incident: string;
  symptoms: string;
  errorLogs: string;
  deploymentInfo: string;
}): {
  fields: {
    title: string;
    incident: string;
    symptoms: string;
    errorLogs: string;
    deploymentInfo: string;
  };
  summary: RedactionSummary;
} {
  const titleR = redactSensitiveText(fields.title);
  const incidentR = redactSensitiveText(fields.incident);
  const symptomsR = redactSensitiveText(fields.symptoms);
  const logsR = redactSensitiveText(fields.errorLogs);
  const deployR = redactSensitiveText(fields.deploymentInfo);

  const categories = new Set<string>([
    ...titleR.summary.categories,
    ...incidentR.summary.categories,
    ...symptomsR.summary.categories,
    ...logsR.summary.categories,
    ...deployR.summary.categories,
  ]);

  return {
    fields: {
      title: titleR.text,
      incident: incidentR.text,
      symptoms: symptomsR.text,
      errorLogs: logsR.text,
      deploymentInfo: deployR.text,
    },
    summary: {
      count:
        titleR.summary.count +
        incidentR.summary.count +
        symptomsR.summary.count +
        logsR.summary.count +
        deployR.summary.count,
      categories: Array.from(categories),
    },
  };
}
