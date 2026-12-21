import { assertEquals, assertRejects } from "jsr:@std/assert@1.0.19";
import { pkgRoot } from "../pkgroot.js";
import { stableBundle } from "../../../deploy/build-stamp.mjs";

Deno.test("offline version follows the program while ignoring a new build stamp", () => {
  const script = 'const build = "123abcd", label = "kept"';
  const base = stableBundle(script, "123abcd");
  assertEquals(stableBundle(script.replace("123abcd", "abcde12"), "abcde12"), base);
  assertEquals(stableBundle(script.replace("kept", "fresh"), "123abcd") === base, false);
  assertEquals(stableBundle(script, ""), script);
});

Deno.test("productSite reads the first origin without installing dependencies", async () => {
  const product = new URL("deploy/product.mjs", pkgRoot(import.meta.url, 3));
  const root = await Deno.makeTempDir();
  try {
    await Deno.mkdir(`${root}/rt`);
    await Deno.writeTextFile(`${root}/deno.json`, JSON.stringify({ nodeModulesDir: "auto" }));
    await Deno.writeTextFile(`${root}/package.json`, JSON.stringify({ dependencies: { preact: "10.27.1" } }));
    await Deno.writeTextFile(`${root}/rt/backend.js`, 'export const ORIGINS = ["https://example.org", "https://example.net"];');
    const run = `const { productSite } = await import(${JSON.stringify(product.href)}); console.log(await productSite());`;
    const { success, stdout, stderr } = await new Deno.Command(Deno.execPath(), {
      args: ["eval", "--no-config", "--no-lock", run],
      cwd: root,
    }).output();
    assertEquals(success, true, new TextDecoder().decode(stderr));
    assertEquals(new TextDecoder().decode(stdout).trim(), "https://example.org");
    await assertRejects(() => Deno.stat(`${root}/node_modules`), Deno.errors.NotFound);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
});
