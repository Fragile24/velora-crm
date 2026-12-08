import { buildCsv } from './csv.util.js';

describe('buildCsv', () => {
  it('escapes commas, quotes, newlines, and formula prefixes', () => {
    const rows = [
      {
        name: 'Vance, "Elena"',
        company: '=SUM(A1:A5)',
        note: 'Line 1\nLine 2',
        revenue: 12000,
      },
    ];

    const csv = buildCsv(rows, [
      { key: 'name', label: 'Name', getValue: (r) => r.name },
      { key: 'company', label: 'Company', getValue: (r) => r.company },
      { key: 'note', label: 'Note', getValue: (r) => r.note },
      { key: 'revenue', label: 'Revenue', getValue: (r) => r.revenue },
    ]);

    expect(csv).toBe(
      [
        'Name,Company,Note,Revenue',
        '"Vance, ""Elena""",\'=SUM(A1:A5),"Line 1\nLine 2",12000',
      ].join('\r\n'),
    );
  });
});
