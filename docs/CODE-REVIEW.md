# Code review

1. Can a consumer use the new API through the documented imports? Check declarations, runtime exports and CSS in a
   packed consumer. Review both inferred types and behavior when updating dependencies. Compare the comments of new
   properties with the code. A test checks that they exist, not that they are true.
2. Is there a single authority for each fact? Prefer a narrowly shared module to parallel constants or forwarded props.
   Question a new exception to the size limits, and a split that only moves lines.
   Does a new prop let an application work, or only look different?
   A focus ring, a heavier weight, a compact height or a transition time comes from a token, and every color role has a
   use.
3. What happens with a keyboard, long text, a different direction, a slow response, an empty result or a failed request?
   Check reachable names, error descriptions, announcements and focus restoration in the rendered state.
4. Verify that styles stay within their intended scope. Inspect both schemes, narrow widths, forced colors and motion.
5. Check server safety, hydration and incremental payload. Confirm regressions are visible to local checks.
6. Report actionable findings with the location, consequence and a case that reproduces it.
