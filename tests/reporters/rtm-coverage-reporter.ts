import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';
import * as fs from 'fs';
import * as path from 'path';
import { RTM_REQUIREMENTS, type RtmDimension } from '../helpers/rtm-manifest';

const DIMENSIONS: RtmDimension[] = ['ui', 'api', 'validation', 'permissions', 'success', 'failure'];

type CellStatus = 'passed' | 'failed' | 'skipped' | 'not-run';

class RtmCoverageReporter implements Reporter {
  private results = new Map<string, CellStatus>();

  onTestEnd(_test: TestCase, result: TestResult): void {
    // Runtime annotations from annotateRtm() live on TestResult, not TestCase.
    const req = result.annotations.find((a) => a.type === 'rtm-id')?.description;
    const dim = result.annotations.find((a) => a.type === 'rtm-dimension')?.description as RtmDimension | undefined;
    if (!req || !dim) return;

    const key = `${req}:${dim}`;
    const status: CellStatus =
      result.status === 'passed' ? 'passed' : result.status === 'skipped' ? 'skipped' : 'failed';
    this.results.set(key, status);
  }

  async onEnd(result: FullResult): Promise<void> {
    const outDir = path.join(process.cwd(), 'docs');
    const outFile = path.join(outDir, '10-playwright-rtm-coverage.md');
    fs.mkdirSync(outDir, { recursive: true });

    let passed = 0;
    let failed = 0;
    let skipped = 0;
    let notRun = 0;

    const lines: string[] = [
      '# Playwright RTM — Missing Test Coverage Report',
      '',
      `Generated: ${new Date().toISOString()}`,
      '',
      `Playwright run: **${result.status}**`,
      '',
      '## Matrix (REQ × dimension)',
      '',
      '| REQ | UI | API | Validation | Permissions | Success | Failure |',
      '|-----|----|----|------------|-------------|---------|---------|',
    ];

    for (const req of RTM_REQUIREMENTS) {
      const cells = DIMENSIONS.map((dim) => {
        const key = `${req.id}:${dim}`;
        const status = this.results.get(key) ?? 'not-run';
        if (status === 'passed') passed += 1;
        else if (status === 'failed') failed += 1;
        else if (status === 'skipped') skipped += 1;
        else notRun += 1;

        const icon =
          status === 'passed' ? '✅' : status === 'skipped' ? '⏭️' : status === 'failed' ? '❌' : '—';
        return icon;
      });
      lines.push(`| ${req.id} | ${cells.join(' | ')} |`);
    }

    lines.push(
      '',
      '## Summary',
      '',
      `- **Passed:** ${passed}`,
      `- **Skipped (not implemented / N/A):** ${skipped}`,
      `- **Failed:** ${failed}`,
      `- **Not run / missing annotation:** ${notRun}`,
      '',
      'Legend: ✅ executed & passed · ⏭️ skipped (feature gap) · ❌ failed · — no test',
      '',
      '## How to run',
      '',
      '```bash',
      '# Terminal 1–2: backend :5001 + frontend :5173 (or let Playwright start them)',
      'npm run test:e2e',
      '```',
      '',
      'Env: `PLAYWRIGHT_API_URL`, `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_SKIP_SERVERS=1`',
      '',
    );

    const gaps: string[] = ['## Gaps (skipped tests = missing product features)', ''];
    for (const req of RTM_REQUIREMENTS) {
      const missingDims = DIMENSIONS.filter((dim) => this.results.get(`${req.id}:${dim}`) === 'skipped');
      if (missingDims.length > 0) {
        gaps.push(`- **${req.id}** ${req.title}: ${missingDims.join(', ')}${req.notes ? ` — ${req.notes}` : ''}`);
      }
    }
    lines.push(...gaps);

    fs.writeFileSync(outFile, lines.join('\n'));
    console.log(`\n[rtm-coverage] Wrote ${outFile}\n`);
  }
}

export default RtmCoverageReporter;
