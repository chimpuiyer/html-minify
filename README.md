# html-minify

Minify HTML: strips comments and collapses inter-tag whitespace while
leaving sensitive content untouched.

## Preserved verbatim

- `<pre>` and `<textarea>` content — whitespace is meaningful
- `<script>` and `<style>` bodies — minifying JS/CSS with regex breaks code
- conditional comments (`<!--[if IE]>...`) — still load-bearing in places

## Usage

```bash
node minify.mjs page.html                 # print result + stats
node minify.mjs page.html -o page.min.html
```

## Sample output

```
page.html: 213 -> 169 bytes (-20.7%)
```

## Honest limitations

This is a whitespace/comment pass, **not** a full minifier:

- attribute values are not re-quoted or deduplicated
- inline JS/CSS is not compressed
- HTML inside `<script type="text/template">` is treated as script content

For aggressive optimization use html-minifier-terser; this tool is for when
you want a safe 15–25% reduction with zero dependencies.

## Requirements

Node.js 18+ (standard library only).

## License

MIT
