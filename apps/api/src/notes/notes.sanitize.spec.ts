import { noteHtmlHasContent, sanitizeNoteHtml } from './notes.sanitize.js';

describe('notes sanitizer', () => {
  it('keeps supported rich-text markup', () => {
    const html =
      '<h2>Q4 plan</h2><p><b>Bold</b> <i>italic</i> <u>under</u></p>' +
      '<ul><li>One</li></ul><blockquote>Quote</blockquote>';

    expect(sanitizeNoteHtml(html)).toBe(html);
  });

  it('removes scripts, event handlers and unsafe attributes', () => {
    const result = sanitizeNoteHtml(
      '<p onclick="steal()" style="color:red">Safe<script>alert(1)</script></p>' +
        '<img src="x" onerror="steal()">',
    );

    expect(result).toBe('<p>Safe</p>');
  });

  it('hardens links and drops javascript: URLs', () => {
    const result = sanitizeNoteHtml(
      '<p><a href="https://velora.io/docs">Docs</a></p>' +
        '<p><a href="javascript:alert(1)">Bad</a></p>',
    );

    expect(result).toContain(
      '<a href="https://velora.io/docs" rel="noopener noreferrer" target="_blank">Docs</a>',
    );
    expect(result).not.toContain('javascript:');
  });

  it('detects empty rich-text content', () => {
    expect(noteHtmlHasContent('<p><br></p>')).toBe(false);
    expect(noteHtmlHasContent('<p>&nbsp;</p>')).toBe(false);
    expect(noteHtmlHasContent('<p>Hello</p>')).toBe(true);
  });
});
