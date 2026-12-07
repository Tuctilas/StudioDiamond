import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/termos')({
  head: () => ({
    meta: [
      { title: 'Termos de Uso — Studio Diamond' },
      {
        name: 'description',
        content:
          'Termos de uso do Studio Diamond: plataforma de venda de conteúdo digital de modelos maiores de 18 anos, assinaturas VIP, presentes, lojinha, direitos de imagem e regras de conteúdo.',
      },
    ],
  }),
  component: Termos,
})

function Item({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl text-ink">{titulo}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  )
}

function Termos() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12 text-sm leading-relaxed text-muted">
      <h1 className="font-display text-3xl text-ink">Termos de Uso</h1>
      <p className="mt-4">
        Ao acessar ou utilizar o Studio Diamond (“plataforma”, “site”), você declara ter{' '}
        <b>18 anos ou mais</b>, ter plena capacidade civil e concordar integralmente com estes Termos
        e com a{' '}
        <a href="/privacidade" className="text-gold-400 underline">
          Política de Privacidade
        </a>
        . Se não concordar, não utilize a plataforma. Os clientes aceitam estes Termos de forma
        expressa no cadastro, com registro de data e hora, o que tem plena validade jurídica (art.
        10, §2º, da MP 2.200-2/2001 e art. 219 do Código Civil).
      </p>

      <Item titulo="1. Definições">
        <ul className="ml-5 list-disc space-y-1">
          <li><b>Plataforma / site:</b> o Studio Diamond, plataforma de venda de conteúdo digital de modelos maiores de 18 anos, administrada pelo Studio Diamond.</li>
          <li><b>Modelo:</b> pessoa maior de 18 anos cujo perfil e conteúdo são publicados e administrados pelo Studio Diamond, ou personagem criada por inteligência artificial (ver item 3).</li>
          <li><b>Usuário / cliente:</b> visitante maior de 18 anos que acessa o site, assina conteúdo exclusivo, envia presentes ou compra na lojinha.</li>
          <li><b>Conteúdo:</b> textos, fotos, vídeos, áudios e dados publicados nos perfis das modelos.</li>
        </ul>
      </Item>

      <Item titulo="2. Natureza da plataforma">
        <p>
          O Studio Diamond é uma <b>plataforma de venda de conteúdo digital</b>: assinaturas VIP com
          conteúdo exclusivo, presentes para as modelos e uma lojinha de itens. A plataforma é
          administrada pelo Studio Diamond, que responde pela publicação e pela moderação do conteúdo.
          Nossa receita decorre das assinaturas, dos presentes e das vendas da lojinha.
        </p>
        <p>
          O Studio Diamond não oferece nem intermedeia encontros ou serviços pessoais. O que a
          plataforma vende é conteúdo digital e os itens da lojinha.
        </p>
      </Item>

      <Item titulo="3. Modelos de inteligência artificial">
        <p>
          Algumas modelos do Studio Diamond são personagens criadas por inteligência artificial. O
          perfil delas avisa que são personagens de IA, e todo o conteúdo delas é gerado por IA; não
          representam pessoas reais.
        </p>
      </Item>

      <Item titulo="4. Ausência de vínculo">
        <p>
          Estes Termos não criam entre o cliente e a plataforma qualquer vínculo além do uso do
          serviço contratado, nem entre o cliente e as modelos qualquer vínculo empregatício,
          societário, de parceria, mandato, representação ou associação.
        </p>
      </Item>

      <Item titulo="5. Cadastro e verificação">
        <p>Para criar uma conta de cliente, o usuário deve:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>confirmar ser maior de 18 anos;</li>
          <li>informar dados verdadeiros e atualizados; e</li>
          <li>aceitar expressamente estes Termos.</li>
        </ul>
        <p>
          A maioridade é confirmada novamente no momento da assinatura de conteúdo, pela data de
          nascimento. Os perfis das modelos humanas são criados pelo Studio Diamond, que confere
          documento de identidade e autorização de uso de imagem antes da publicação. Esses dados de
          verificação são <b>confidenciais</b>, guardados em área restrita e acessíveis apenas à
          moderação.
        </p>
      </Item>

      <Item titulo="6. Responsabilidade pelo conteúdo">
        <p>
          O Studio Diamond administra os perfis e é responsável pelo conteúdo publicado neles. Ao
          publicar conteúdo de modelo humana, o Studio Diamond garante que: (i) a pessoa retratada é
          maior de 18 anos; (ii) existe autorização de uso de imagem; (iii) detém os direitos
          necessários para divulgar o material; e (iv) o conteúdo não viola lei, direito de terceiros
          ou estes Termos.
        </p>
        <p>
          O cliente é responsável pelo uso que faz da plataforma e do conteúdo acessado, e concorda em{' '}
          <b>indenizar e isentar</b> o Studio Diamond, seus titulares, sócios, administradores e
          colaboradores de reclamação, ação, perda, multa ou despesa (incluindo honorários advocatícios
          e custas) decorrente da violação destes Termos, da lei ou de direitos de terceiros por sua
          conduta, inclusive da divulgação indevida de conteúdo exclusivo.
        </p>
      </Item>

      <Item titulo="7. Direitos autorais e de imagem">
        <p>
          Os direitos autorais de fotos e vídeos pertencem a quem os produziu, nos termos da{' '}
          <b>Lei nº 9.610/98</b> (art. 7º, VII), e os direitos de imagem pertencem à pessoa retratada.
          O conteúdo é licenciado ao cliente apenas para fruição pessoal; não há transferência de
          direitos. Pedidos de remoção por uso indevido de imagem podem ser feitos pelo e-mail{' '}
          <a href="mailto:studio.diamond031@gmail.com" className="text-gold-400 underline">
            studio.diamond031@gmail.com
          </a>{' '}
          e são tratados com prioridade; a plataforma não responde pelo uso indevido do material por
          terceiros.
        </p>
      </Item>

      <Item titulo="8. Conteúdo proibido — tolerância zero">
        <p>É terminantemente proibido publicar, enviar ou solicitar:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>qualquer conteúdo envolvendo menores de 18 anos ou que aparente menoridade (crime — ECA, Lei 8.069/90);</li>
          <li>conteúdo de terceiros ou sem o consentimento da pessoa retratada, inclusive imagens íntimas não consentidas;</li>
          <li>material que indique tráfico de pessoas, exploração, coação ou qualquer crime;</li>
          <li>qualquer atividade ilegal.</li>
        </ul>
        <p>
          Conteúdo dessa natureza é removido imediatamente e <b>comunicado às autoridades competentes</b>,
          com preservação de registros, na forma da lei.
        </p>
      </Item>

      <Item titulo="9. Responsabilidade por conteúdo de terceiros (Marco Civil da Internet)">
        <p>
          Na forma da <b>Lei nº 12.965/2014 (Marco Civil da Internet)</b>, a plataforma, como provedora
          de aplicações, <b>não responde</b> por conteúdo gerado por usuários, salvo se, após{' '}
          <b>ordem judicial específica</b>, não tomar providências para a sua remoção (art. 19). Em
          caso de divulgação de imagens íntimas sem consentimento, a remoção ocorre mediante simples
          notificação do interessado (art. 21). A plataforma age de forma diligente diante de
          notificações fundamentadas.
        </p>
      </Item>

      <Item titulo="10. Conteúdo VIP, presentes, lojinha e pagamentos">
        <p>
          A área restrita (“VIP”) hospeda conteúdo exclusivo das modelos, publicado pelo Studio
          Diamond. Os presentes são valores enviados pelo cliente a uma modelo, e a lojinha reúne itens
          vendidos pelo Studio Diamond. Os pagamentos (assinaturas, presentes e compras) são
          processados por <b>instituição de pagamento parceira</b>; a plataforma não armazena dados
          completos de cartão.
        </p>
        <p>
          O acesso ao conteúdo VIP é <b>pessoal e intransferível</b>. É expressamente proibido gravar,
          copiar, redistribuir, revender ou divulgar, por qualquer meio, o conteúdo exclusivo. O
          usuário que o fizer responde civil e criminalmente e indenizará a modelo e a plataforma.
        </p>
      </Item>

      <Item titulo="11. Cancelamento, suspensão e remoção">
        <p>
          O cliente pode cancelar a renovação de uma assinatura e excluir a própria conta a qualquer
          momento pelo painel. O período já contratado pode ser usufruído até o fim da validade
          informada no momento da contratação. A plataforma pode suspender o acesso ou remover conteúdo
          em caso de violação destes Termos ou de denúncias fundamentadas, <b>sem obrigatoriedade de
          comunicação prévia</b> nesses casos, e sem direito a reembolso quando houver violação.
        </p>
      </Item>

      <Item titulo="12. Curadoria e reserva de direito">
        <p>
          Para preservar a qualidade da vitrine, o Studio Diamond pode, a seu critério, recusar,
          editar a disposição ou retirar perfis e conteúdos que não atendam ao padrão do site.
        </p>
      </Item>

      <Item titulo="13. Conduta do usuário">
        <p>
          O usuário compromete-se a usar a plataforma de forma lícita e respeitosa, a não assediar
          modelos nem a equipe, a não tentar burlar a verificação de idade e a não utilizar o conteúdo
          para fins ilícitos. O descumprimento autoriza o bloqueio do acesso, sem prejuízo das medidas
          cabíveis.
        </p>
      </Item>

      <Item titulo="14. Limitação de responsabilidade">
        <p>
          A plataforma fornece o serviço <b>“no estado em que se encontra”</b>, sem garantia de
          disponibilidade ininterrupta ou de resultado. Não nos responsabilizamos por danos diretos ou
          indiretos decorrentes de conduta de terceiros, de falhas de serviços de pagamento ou de
          conexão, nem por caso fortuito ou força maior. O uso da plataforma é por conta e risco do
          usuário.
        </p>
      </Item>

      <Item titulo="15. Privacidade e proteção de dados (LGPD)">
        <p>
          Tratamos dados pessoais conforme a <b>LGPD (Lei nº 13.709/18)</b>. Documentos e vídeos de
          verificação têm acesso restrito e finalidade exclusiva de conferência de identidade e
          maioridade. Detalhes na{' '}
          <a href="/privacidade" className="text-gold-400 underline">
            Política de Privacidade
          </a>
          .
        </p>
      </Item>

      <Item titulo="16. Disposições gerais">
        <p>
          A eventual tolerância quanto a qualquer descumprimento não significa renúncia ou novação. Se
          alguma cláusula for considerada inválida, as demais permanecem em pleno vigor. Estes Termos
          podem ser atualizados a qualquer momento; a versão vigente é a publicada nesta página.
        </p>
      </Item>

      <Item titulo="17. Lei aplicável e foro">
        <p>
          Estes Termos são regidos pela legislação brasileira. Fica eleito o foro da comarca de{' '}
          <b>Belo Horizonte/MG</b> para dirimir quaisquer questões não resolvidas amigavelmente, com
          renúncia a qualquer outro, por mais privilegiado que seja.
        </p>
      </Item>

      <Item titulo="18. Contato">
        <p>
          Dúvidas, solicitações ou denúncias:{' '}
          <a href="mailto:studio.diamond031@gmail.com" className="text-gold-400 underline">
            studio.diamond031@gmail.com
          </a>
          .
        </p>
      </Item>

      <p className="mt-10 text-xs text-muted">Última atualização: dezembro de 2026.</p>
    </div>
  )
}
