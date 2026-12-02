import math, { Math } from "@comark/nuxt/plugins/math";
import highlight from "@comark/nuxt/plugins/highlight";
import bash from "@shikijs/langs/bash";
import shellscript from "@shikijs/langs/shellscript";
import html from "@shikijs/langs/html";
import vue from "@shikijs/langs/vue";
import javascript from "@shikijs/langs/javascript";
import jsx from "@shikijs/langs/jsx";
import json from "@shikijs/langs/json";
import latex from "@shikijs/langs/latex";
import markdown from "@shikijs/langs/markdown";
import css from "@shikijs/langs/css";
import python from "@shikijs/langs/python";
import sql from "@shikijs/langs/sql";
import go from "@shikijs/langs/go";
import typescript from "@shikijs/langs/typescript";
import tsx from "@shikijs/langs/tsx";
import yaml from "@shikijs/langs/yaml";
import rust from "@shikijs/langs/rust";
import java from "@shikijs/langs/java";
import c from "@shikijs/langs/c";
import cpp from "@shikijs/langs/cpp";
import ruby from "@shikijs/langs/ruby";
import php from "@shikijs/langs/php";
import swift from "@shikijs/langs/swift";
import kotlin from "@shikijs/langs/kotlin";
import diff from "@shikijs/langs/diff";
import dockerfile from "@shikijs/langs/dockerfile";
import xml from "@shikijs/langs/xml";
import toml from "@shikijs/langs/toml";
import graphql from "@shikijs/langs/graphql";
import SourceLink from "./SourceLink.vue";
import TableRenderer from "./TableRenderer.vue";
import ProseThead from "../prose/Thead.vue";
import ProseTbody from "../prose/Tbody.vue";
import ProseTr from "../prose/Tr.vue";
import ProseTh from "../prose/Th.vue";
import ProseTd from "../prose/Td.vue";

export default defineMarkdownComponent({
  name: "ChatComark",
  plugins: [
    math(),
    highlight({
      languages: [
        html,
        css,
        javascript,
        jsx,
        typescript,
        tsx,
        vue,
        bash,
        shellscript,
        json,
        yaml,
        markdown,
        latex,
        python,
        sql,
        go,
        rust,
        java,
        c,
        cpp,
        ruby,
        php,
        swift,
        kotlin,
        diff,
        dockerfile,
        xml,
        toml,
        graphql,
      ],
    }),
  ],
  components: {
    math: Math,
    "source-link": SourceLink,
    table: TableRenderer,
    thead: ProseThead,
    tbody: ProseTbody,
    tr: ProseTr,
    th: ProseTh,
    td: ProseTd,
  },
  class: "*:first:mt-0 *:last:mb-0",
});
