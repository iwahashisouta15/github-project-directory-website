import { syncRepositories } from "@/lib/sync";

const seed = process.argv.includes("--seed");
syncRepositories({ seed }).then((result) => {
  console.log(JSON.stringify(result, null, 2));
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
