import { z } from 'zod';

/** Longest answers the form accepts; also enforced by the inputs' maxLength. */
export const REPORT_LIMITS = { doing: 500, wrong: 1500, expected: 500 } as const;

/** What the "Report a problem" form sends. Context fields are filled in by the browser. */
export const BugReportSchema = z.object({
  doing: z.string().trim().min(3, 'Please say what you were trying to do.').max(REPORT_LIMITS.doing),
  wrong: z.string().trim().min(5, 'Please say what went wrong.').max(REPORT_LIMITS.wrong),
  expected: z.string().trim().max(REPORT_LIMITS.expected).optional().default(''),
  /** The page the person came from, e.g. "/s/candy-demo/menu". */
  page: z.string().trim().max(500).optional().default(''),
  /** Shop slug when the report starts on a shop page. */
  shop: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,63}$/)
    .optional(),
  context: z
    .object({
      userAgent: z.string().max(400).optional(),
      viewport: z.string().max(40).optional(),
      language: z.string().max(40).optional(),
    })
    .optional()
    .default({}),
  /** Left empty by people; bots that fill every field are quietly ignored. */
  website: z.string().max(200).optional().default(''),
});

export type BugReportInput = z.input<typeof BugReportSchema>;
export type BugReport = z.output<typeof BugReportSchema>;
