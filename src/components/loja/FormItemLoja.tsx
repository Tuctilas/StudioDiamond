import { useId, useState } from "react";

import { validarItem } from "#/lib/loja";
import type { ModoItem } from "#/lib/loja";
import type { ItemLoja, NovoItem } from "#/lib/loja-queries";
import { supabase } from "#/lib/supabase";

const rotulo =
  "mb-1 block text-xs font-semibold uppercase tracking-wider text-muted";
const MAX_FOTOS = 4;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

const num = (s: string) =>
  s.trim() === "" ? null : Number(s.replace(",", "."));

/** Formulário de item da Lojinha (criar/editar). Fotos vão para loja-itens/<uid>/. */
export function FormItemLoja({
  uid,
  inicial,
  onSalvar,
  onCancelar,
}: {
  uid: string;
  inicial?: ItemLoja;
  onSalvar: (i: NovoItem, enviar: boolean) => Promise<string | null>;
  onCancelar?: () => void;
}) {
  const id = useId();
  // item já publicado: editar manda de volta para análise; não vira rascunho
  const publicado =
    inicial?.status === "ativo" || inicial?.status === "pausado";
  const [nome, setNome] = useState(inicial?.nome ?? "");
  const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
  const [fotos, setFotos] = useState<string[]>(inicial?.fotos ?? []);
  const [modo, setModo] = useState<ModoItem>(inicial?.modo ?? "fixo");
  const [preco, setPreco] = useState(
    inicial?.preco != null ? String(inicial.preco) : "",
  );
  const [quantidade, setQuantidade] = useState(
    String(inicial?.quantidade ?? 1),
  );
  const [lanceInicial, setLanceInicial] = useState(
    inicial?.lance_inicial != null ? String(inicial.lance_inicial) : "",
  );
  const [dias, setDias] = useState(String(inicial?.duracao_dias ?? 3));
  const [encontro, setEncontro] = useState(inicial?.entrega_encontro ?? false);
  const [correios, setCorreios] = useState(inicial?.entrega_correios ?? false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function adicionarFotos(files: FileList | null) {
    if (!files?.length) return;
    setMsg("");
    const livres = MAX_FOTOS - fotos.length;
    const lista = Array.from(files).slice(0, livres);
    if (lista.some((f) => !TIPOS.includes(f.type)))
      return setMsg("Use fotos JPG, PNG ou WEBP.");
    if (lista.some((f) => f.size > 10 * 1024 * 1024))
      return setMsg("Cada foto pode ter até 10 MB.");
    setBusy(true);
    const novas: string[] = [];
    for (const f of lista) {
      const ext =
        f.type === "image/png"
          ? "png"
          : f.type === "image/webp"
            ? "webp"
            : "jpg";
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("loja-itens")
        .upload(path, f);
      if (error) {
        setMsg(`Erro ao enviar foto: ${error.message}`);
        break;
      }
      novas.push(
        supabase.storage.from("loja-itens").getPublicUrl(path).data.publicUrl,
      );
    }
    setFotos((a) => [...a, ...novas].slice(0, MAX_FOTOS));
    setBusy(false);
  }

  async function salvar(enviar: boolean) {
    setMsg("");
    const item: NovoItem = {
      nome: nome.trim(),
      descricao: descricao.trim() || null,
      fotos,
      modo,
      preco: modo === "fixo" ? num(preco) : null,
      quantidade: modo === "fixo" ? (num(quantidade) ?? 0) : 1,
      lance_inicial: modo === "leilao" ? num(lanceInicial) : null,
      duracao_dias: modo === "leilao" ? num(dias) : null,
      entrega_encontro: encontro,
      entrega_correios: correios,
    };
    const erro = validarItem({
      nome: item.nome,
      modo,
      preco: item.preco,
      quantidade: item.quantidade,
      lanceInicial: item.lance_inicial,
      dias: item.duracao_dias,
      encontro,
      correios,
      // rascunho pode ficar sem foto; o resto o banco exige sempre
      fotos: enviar ? fotos.length : Math.max(1, fotos.length),
    });
    if (erro) return setMsg(erro);
    setBusy(true);
    const r = await onSalvar(item, enviar);
    setBusy(false);
    if (r) setMsg(r);
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${id}-nome`} className={rotulo}>
          Nome do item
        </label>
        <input
          id={`${id}-nome`}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={80}
          className="campo"
        />
      </div>
      <div>
        <label htmlFor={`${id}-desc`} className={rotulo}>
          Descrição (opcional)
        </label>
        <textarea
          id={`${id}-desc`}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          maxLength={1000}
          rows={3}
          className="campo"
        />
        <p className="mt-1 text-[11px] text-muted">
          Telefones, @ e links são removidos automaticamente.
        </p>
      </div>

      <div>
        <p className={rotulo}>
          Fotos ({fotos.length}/{MAX_FOTOS})
        </p>
        <div className="flex flex-wrap gap-2">
          {fotos.map((f) => (
            <div
              key={f}
              className="relative h-20 w-20 overflow-hidden rounded-lg"
            >
              <img src={f} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label="Remover foto"
                onClick={() => setFotos((a) => a.filter((x) => x !== f))}
                className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs text-white"
              >
                ×
              </button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && (
            <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed border-gold-500/40 text-2xl text-gold-400">
              +
              <input
                type="file"
                accept={TIPOS.join(",")}
                multiple
                className="sr-only"
                onChange={(e) => {
                  void adicionarFotos(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>

      <div>
        <p className={rotulo}>
          Tipo de venda{inicial ? " (não muda depois de criado)" : ""}
        </p>
        <div className="flex gap-2">
          {(
            [
              ["fixo", "Preço fixo"],
              ["leilao", "Leilão"],
            ] as const
          ).map(([m, r]) => (
            <button
              key={m}
              type="button"
              aria-pressed={modo === m}
              disabled={!!inicial && modo !== m}
              onClick={() => setModo(m)}
              className={`min-h-[44px] flex-1 rounded-xl border px-3 text-sm transition ${
                modo === m
                  ? "border-gold-400 bg-gold-500/10 text-gold-300"
                  : "border-white/10 text-muted"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {modo === "fixo" ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${id}-preco`} className={rotulo}>
              Preço (R$)
            </label>
            <input
              id={`${id}-preco`}
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              inputMode="decimal"
              className="campo"
            />
          </div>
          <div>
            <label htmlFor={`${id}-qtd`} className={rotulo}>
              Quantidade
            </label>
            <input
              id={`${id}-qtd`}
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="campo"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${id}-lance`} className={rotulo}>
              Lance inicial (R$)
            </label>
            <input
              id={`${id}-lance`}
              value={lanceInicial}
              onChange={(e) => setLanceInicial(e.target.value)}
              inputMode="decimal"
              className="campo"
            />
          </div>
          <div>
            <label htmlFor={`${id}-dias`} className={rotulo}>
              Duração
            </label>
            <select
              id={`${id}-dias`}
              value={dias}
              onChange={(e) => setDias(e.target.value)}
              className="campo"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} {d === 1 ? "dia" : "dias"}
                </option>
              ))}
            </select>
          </div>
          <p className="col-span-2 text-[11px] text-muted">
            O leilão começa quando o item for aprovado. Depois do primeiro lance
            ele não pode ser editado.
          </p>
        </div>
      )}

      <div>
        <p className={rotulo}>Entrega</p>
        <label className="flex min-h-[40px] items-center gap-2 text-sm text-ink/85">
          <input
            type="checkbox"
            checked={encontro}
            onChange={(e) => setEncontro(e.target.checked)}
          />{" "}
          Em mãos no encontro
        </label>
        <label className="flex min-h-[40px] items-center gap-2 text-sm text-ink/85">
          <input
            type="checkbox"
            checked={correios}
            onChange={(e) => setCorreios(e.target.checked)}
          />{" "}
          Pelos Correios (frete incluso no preço)
        </label>
      </div>

      {msg && <p className="text-sm text-red-400">{msg}</p>}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => salvar(true)}
          disabled={busy}
          className="min-h-[44px] flex-1 rounded-xl bg-gradient-to-r from-gold-500 to-gold-700 px-5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          Enviar para análise
        </button>
        {!publicado && (
          <button
            type="button"
            onClick={() => salvar(false)}
            disabled={busy}
            className="min-h-[44px] rounded-xl border border-gold-500/40 px-5 text-sm text-gold-300 transition hover:bg-gold-500/10 disabled:opacity-60"
          >
            Salvar rascunho
          </button>
        )}
        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="min-h-[44px] px-3 text-sm text-muted hover:text-ink"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
