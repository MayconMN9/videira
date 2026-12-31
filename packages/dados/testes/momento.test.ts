import { expect, test } from "bun:test";
import { diaRelativo, momentoAoVivo, saudacao } from "../src/formato";

const em = (h: string, d = "2026-11-18") => `${d}T${h}:00-03:00`;

test("saudação acompanha a hora da igreja", () => {
  expect(saudacao(em("04:59"))).toBe("Boa noite");
  expect(saudacao(em("05:00"))).toBe("Bom dia");
  expect(saudacao(em("12:00"))).toBe("Boa tarde");
  expect(saudacao(em("18:00"))).toBe("Boa noite");
});

test("culto: começa em, acontecendo agora e acabou", () => {
  expect(momentoAoVivo(em("19:30"), null, em("17:00"))).toBeNull();
  expect(momentoAoVivo(em("19:30"), null, em("17:45"))?.texto).toBe("Começa em 1h45");
  expect(momentoAoVivo(em("19:30"), null, em("19:10"))?.texto).toBe("Começa em 20 min");
  expect(momentoAoVivo(em("19:30"), null, em("19:30"))).toEqual({ agora: true, texto: "Acontecendo agora" });
  expect(momentoAoVivo(em("19:30"), em("21:00"), em("21:00"))).toBeNull();
  expect(momentoAoVivo(em("19:30"), null, em("21:30"))).toBeNull();
});

test("dia relativo", () => {
  expect(diaRelativo(em("20:00"), em("08:00"))).toBe("Hoje");
  expect(diaRelativo(em("20:00", "2026-11-19"), em("23:00"))).toBe("Amanhã");
  expect(diaRelativo(em("20:00", "2026-11-20"), em("08:00"))).toBe("Sex, 20");
  expect(diaRelativo(em("20:00", "2026-12-18"), em("08:00"))).toBe("18/12");
});
