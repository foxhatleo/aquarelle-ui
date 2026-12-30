import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as wait } from "node:timers/promises";

export async function serve(command, args, options, check) {
  const host = "127.0.0.1";
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");
  const url = `http://${host}:${port}`;
  const child = spawn(command, [...args, "--port", String(port)], options);
  const done = once(child, "exit");
  let refusal;
  try {
    for (let n = 0; n < 150; n++) {
      if (child.exitCode !== null || child.signalCode) throw Error("Preview exited unexpectedly");
      let ready = false;
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
        await response.body?.cancel();
        ready = response.ok;
        refusal = Error(`Preview answered ${response.status}`);
      } catch (error) {
        // A server that is still starting can refuse, reset or drop a connection. Only its exit or the last try is final.
        refusal = error;
      }
      if (ready) return await check(url);
      await wait(100);
    }
    throw Error(`Could not reach ${url}`, { cause: refusal });
  } finally {
    child.kill();
    await done;
  }
}
