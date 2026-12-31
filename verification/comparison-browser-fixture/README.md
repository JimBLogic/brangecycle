# Isolated comparison browser fixture

[Español](README.es.md)

This uses the actual Comparison, LocaleLink and DailyReadingPanel components from a supplied BrangeCycle checkout, bundled with that checkout's installed locked React and esbuild. The response data and delays are synthetic. It does not import provider data or deploy anything, and mock fetch accepts only the local comparison path. This is real browser rendering of a component harness, not a complete Site, framework-routing trace, or an operational data test.

1. Prepare the exact reviewed BrangeCycle source checkout and its locked dependencies according to the root guide.
2. Run, from the GitHub mirror root (the output directory must not exist):

```sh
node verification/comparison-browser-fixture/build.mjs sites-current ./comparison-fixture-local
```

The same command works from PowerShell or Bash with Node and dependencies already installed. No dependency is installed automatically. The build hashes its source inputs and output. Serve the resulting `dist` using an existing local static server you trust, or the supported Sites managed local preview (`sites-preview start <absolute-output-directory>`, where available). Do not register/publish a Site for this test. If the preview cannot be reached, record the limitation.

3. In a real browser, open the local preview. The initial committed selection is Previous edition. Inject a stale server week remount: the address is unchanged. The candidate must display Previous, temporarily withhold the wrong baseline and settle on 30 December. A matching SSR remount must not create a request. Trigger the external location week event: selection and baseline must settle to 24 December. Simulate pageshow back to previous: compare the selection and language link to the address.
4. Trigger day, week, previous and rapid Back/Forward. The mocked slow week response intentionally ignores abort; only the latest period may render. Previous pending must say Comparing. For a custom invalid date, the previous committed choice remains selected and no request is sent. A valid date commits; re-clicking the same valid period revalidates without another identical history entry.
5. The local `/mobile.html` embeds the isolated component at widths 320 and 360 CSS pixels; this checks narrow browser layout only, not a physical phone, full Site or real mobile browser.

Separate production history interaction must still be verified independently. Preserve each observed result and failures; do not infer framework root cause or future absence of races from these fixture checks.
