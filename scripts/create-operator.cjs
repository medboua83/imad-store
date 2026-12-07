try {
  if (process.argv.length !== 5) throw Error();
  const [name, origin, output] = process.argv.slice(2);
  require("./operator-profile.cjs").createOperatorProfile({ name, origin, output });
  console.log("Profil opérateur créé dans le dossier privé. Aucun secret affiché.");
} catch {
  console.error("Création refusée : nom, origine HTTPS exacte et nouveau dossier privé requis.");
  process.exitCode = 1;
}
