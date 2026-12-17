const { readdirSync, readFileSync } = require("fs");
const { join } = require("path");
const yaml = require("js-yaml");

const HANDLERS_DIR = join(__dirname, "../src/handlers");

const funcoesDeProducao = () =>
  readdirSync(HANDLERS_DIR).flatMap((dominio) =>
    Object.entries(
      yaml.load(
        readFileSync(join(HANDLERS_DIR, dominio, "functions.yml"), "utf8"),
      ),
    ),
  );

const rotasSemAuthorizer = (events = []) =>
  events
    .filter((event) => event.httpApi)
    .map(({ httpApi: { method, path } }) => ({ httpApi: { method, path } }));

module.exports = Object.fromEntries(
  funcoesDeProducao()
    .map(([nome, { handler, events }]) => [
      nome,
      { handler, events: rotasSemAuthorizer(events) },
    ])
    .filter(([, { events }]) => events.length > 0),
);
