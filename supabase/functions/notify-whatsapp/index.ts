import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  tipo: "presente_comprado" | "lista_criada" | "presente_adicionado" | "presente_removido" | "lista_compartilhada";
  dados: {
    presente_id?: string;
    lista_id?: string;
    membro_id?: string;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Parsear request
    const requestBody = await req.json();
    const { tipo, dados, requestId: clientRequestId }: NotificationRequest & { requestId?: string } = requestBody;
    const requestId = clientRequestId || `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();

    console.log(`[${requestId}] [${timestamp}] === INÍCIO NOTIFICAÇÃO WHATSAPP ===`);
    console.log(`[${requestId}] Tipo de notificação:`, tipo);
    console.log(`[${requestId}] Dados recebidos:`, dados);

    // 2. Inicializar Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 3. Buscar dados necessários baseado no tipo
    let membrosParaNotificar: any[] = [];
    let mensagem = "";
    let dadosCompletos: any = {};

    if (tipo === "lista_compartilhada") {
      console.log(`[${requestId}] Buscando dados do compartilhamento:`, dados.lista_id, dados.membro_id);

      // Buscar dados da lista
      const { data: lista, error: listaError } = await supabase
        .from("listas")
        .select("*")
        .eq("id", dados.lista_id)
        .single();

      if (listaError) {
        console.error(`[${requestId}] ❌ Erro ao buscar lista:`, listaError);
        throw listaError;
      }

      // Buscar dados do criador da lista separadamente
      const { data: criador, error: criadorError } = await supabase
        .from("profiles")
        .select("nome")
        .eq("id", lista.user_id)
        .single();

      if (criadorError) {
        console.error(`[${requestId}] ❌ Erro ao buscar criador:`, criadorError);
      }

      // Buscar dados do novo membro
      const { data: novoMembro, error: membroError } = await supabase
        .from("profiles")
        .select("id, nome, telefone")
        .eq("id", dados.membro_id)
        .single();

      if (membroError) {
        console.error(`[${requestId}] ❌ Erro ao buscar novo membro:`, membroError);
        throw membroError;
      }

      console.log(`[${requestId}] ✅ Lista encontrada:`, lista?.titulo);
      console.log(`[${requestId}] ✅ Novo membro:`, novoMembro?.nome);

      dadosCompletos = {
        ...lista,
        criador: criador,
        novo_membro: novoMembro,
      };

      // Notificar APENAS o novo membro
      if (novoMembro.telefone) {
        membrosParaNotificar = [{
          user_id: novoMembro.id,
          profiles: novoMembro,
        }];
        console.log(`[${requestId}] 📱 Vai notificar o novo membro: ${novoMembro.nome}`);
      } else {
        console.log(`[${requestId}] ⚠️ Novo membro não tem telefone cadastrado`);
      }
    } else if (tipo === "presente_comprado" || tipo === "presente_adicionado" || tipo === "presente_removido") {
      console.log(`[${requestId}] Buscando dados do presente:`, dados.presente_id);

      // Buscar dados do presente e da lista
      const { data: presente, error: presenteError } = await supabase
        .from("presentes")
        .select(
          `
          *,
          criador:profiles!criado_por(nome),
          lista:listas(titulo, id)
        `,
        )
        .eq("id", dados.presente_id)
        .single();

      if (presenteError) {
        console.error(`[${requestId}] ❌ Erro ao buscar presente:`, presenteError);
        throw presenteError;
      }

      console.log(`[${requestId}] ✅ Presente encontrado:`, presente?.titulo);
      console.log(`[${requestId}] Criado por:`, presente?.criado_por);
      dadosCompletos = presente;

      // Buscar membros da lista (exceto quem fez a ação)
      const { data: membros, error: membrosError } = await supabase
        .from("lista_membros")
        .select(
          `
          user_id,
          profiles!lista_membros_user_id_fkey(telefone, nome)
        `,
        )
        .eq("lista_id", presente.lista.id)
        .neq("user_id", presente.criado_por);

      if (membrosError) {
        console.error(`[${requestId}] ❌ Erro ao buscar membros:`, membrosError);
        throw membrosError;
      }

      console.log(`[${requestId}] 📋 Encontrados ${membros?.length || 0} membros para notificar`);
      if (membros && membros.length > 0) {
        console.log(`[${requestId}] 👥 Membros:`, membros.map(m => {
          const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
          return {
            user_id: m.user_id,
            nome: profile?.nome,
            tem_telefone: !!profile?.telefone
          };
        }));
      }
      membrosParaNotificar = membros || [];
    } else if (tipo === "lista_criada") {
      console.log(`[${requestId}] Buscando dados da lista:`, dados.lista_id);

      // Buscar dados da lista
      const { data: lista, error: listaError } = await supabase
        .from("listas")
        .select("*")
        .eq("id", dados.lista_id)
        .single();

      if (listaError) {
        console.error(`[${requestId}] ❌ Erro ao buscar lista:`, listaError);
        throw listaError;
      }

      // Buscar dados do criador da lista separadamente
      const { data: criador, error: criadorError } = await supabase
        .from("profiles")
        .select("nome")
        .eq("id", lista.user_id)
        .single();

      if (criadorError) {
        console.error(`[${requestId}] ❌ Erro ao buscar criador:`, criadorError);
      }

      console.log(`[${requestId}] ✅ Lista encontrada:`, lista?.titulo);
      dadosCompletos = {
        ...lista,
        criador: criador,
      };

      // Buscar membros (exceto o criador)
      const { data: membros, error: membrosError } = await supabase
        .from("lista_membros")
        .select(
          `
          user_id,
          profiles!lista_membros_user_id_fkey(telefone, nome)
        `,
        )
        .eq("lista_id", dados.lista_id)
        .neq("user_id", lista.user_id);

      if (membrosError) {
        console.error(`[${requestId}] ❌ Erro ao buscar membros:`, membrosError);
        throw membrosError;
      }

      console.log(`[${requestId}] 📋 Encontrados ${membros?.length || 0} membros para notificar`);
      membrosParaNotificar = membros || [];
    }

    // 4. Montar mensagem e preparar payload
    const textoMensagem = montarMensagem(tipo, dadosCompletos);
    console.log(`[${requestId}] 📝 Mensagem montada:`, textoMensagem);

    // 5. Enviar notificações para cada membro
    const evolutionUrl = Deno.env.get("EVOLUTION_API_URL")!;
    const evolutionKey = Deno.env.get("EVOLUTION_API_KEY")!;
    const instanceName = Deno.env.get("EVOLUTION_INSTANCE_NAME")!

    console.log(`[${requestId}] 🔧 Evolution API URL:`, evolutionUrl);
    console.log(`[${requestId}] 🔧 Instance Name:`, instanceName);

    if (membrosParaNotificar.length === 0) {
      console.log(`[${requestId}] ⚠️ Nenhum membro para notificar`);
      return new Response(
        JSON.stringify({
          sucesso: true,
          mensagem: "Nenhum membro para notificar",
          resultados: [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const resultados = await Promise.allSettled(
      membrosParaNotificar.map(async (membro: any) => {
        const profile = Array.isArray(membro.profiles) ? membro.profiles[0] : membro.profiles;
        const telefone = profile?.telefone;
        const nome = profile?.nome || "Usuário";

        if (!telefone) {
          console.log(`[${requestId}] ⚠️ Membro ${nome} não tem telefone cadastrado - IGNORANDO`);
          return { success: false, nome, motivo: "sem_telefone" };
        }

        // Adicionar prefixo 55 ao telefone brasileiro
        const numeroCompleto = `55${telefone}`;
        console.log(`[${requestId}] 📱 Enviando para ${nome} (${numeroCompleto})`);

        try {
          // SEMPRE usar sendText, com link incluído no texto quando necessário
          console.log(`[${requestId}] 📤 Enviando mensagem para ${nome}...`);
          const response = await fetch(`${evolutionUrl}/message/sendText/${instanceName}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: evolutionKey,
            },
            body: JSON.stringify({
              number: numeroCompleto,
              text: textoMensagem,
            }),
          });

          const responseText = await response.text();
          console.log(`[${requestId}] 📥 Resposta da Evolution API para ${nome}:`, responseText);

          if (!response.ok) {
            console.error(`[${requestId}] ❌ Erro ao enviar para ${nome} (${numeroCompleto}):`, responseText);
            return { success: false, nome, numeroCompleto, erro: responseText };
          }

          console.log(`[${requestId}] ✅ Mensagem enviada com sucesso para ${nome}`);
          return { success: true, nome, numeroCompleto };
        } catch (error: any) {
          console.error(`[${requestId}] ❌ Exceção ao enviar para ${nome}:`, error.message);
          return { success: false, nome, numeroCompleto, erro: error.message };
        }
      }),
    );

    const resultadosProcessados = resultados.map((r: any) =>
      r.status === "fulfilled" ? r.value : { success: false, erro: r.reason },
    );

    console.log(`[${requestId}] === RESULTADOS FINAIS ===`);
    console.log(`[${requestId}]`, JSON.stringify(resultadosProcessados, null, 2));
    console.log(`[${requestId}] === FIM NOTIFICAÇÃO WHATSAPP ===`);

    return new Response(
      JSON.stringify({
        sucesso: true,
        mensagem: "Notificações processadas",
        resultados: resultadosProcessados,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: any) {
    console.error("❌ ERRO GERAL na edge function:", error);
    return new Response(
      JSON.stringify({
        sucesso: false,
        erro: error.message,
        stack: error.stack,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});

function montarMensagem(tipo: string, dados: any): string {
  switch (tipo) {
    case "lista_compartilhada":
      return `🎉 *Você foi adicionado a uma lista!*

${dados.criador?.nome || "Alguém"} compartilhou a lista com você:
📋 *${dados.titulo}*

Agora você pode visualizar e adicionar presentes nesta lista.

Acesse o sistema para ver todos os itens! 🎁`;

    case "presente_comprado":
      return `🎁 *Lista de Presentes*

Boa notícia! ${dados.criador?.nome || "Alguém"} comprou o presente:
📦 *${dados.titulo}*
${dados.preco ? `💰 ${dados.preco}` : ""}

Lista: ${dados.lista?.titulo || "Sem nome"}`;

    case "lista_criada":
      return `🎉 *Nova Lista Criada!*

${dados.criador?.nome || "Alguém"} criou uma nova lista:
📋 *${dados.titulo}*

Acesse agora para ver e adicionar presentes!`;

    case "presente_adicionado":
      let mensagemAdicionado = `✨ *Novo Presente Adicionado*

${dados.criador?.nome || "Alguém"} adicionou um presente na lista:

📦 *${dados.titulo}*
${dados.preco ? `💰 ${dados.preco}` : ""}
${dados.loja ? `🏪 Loja: ${dados.loja}` : ""}

Lista: ${dados.lista?.titulo || "Sem nome"}`;

      // Adicionar notas se existirem
      if (dados.notas) {
        mensagemAdicionado += `\n\n📝 Observações:\n${dados.notas}`;
      }

      // Incluir link do produto diretamente no texto
      if (dados.url_produto) {
        mensagemAdicionado += `\n\n🔗 *Ver Produto:*\n${dados.url_produto}`;
      }

      return mensagemAdicionado;

    case "presente_removido":
      return `🗑️ *Presente Removido*

${dados.criador?.nome || "Alguém"} removeu um presente da lista:

📦 ${dados.titulo}
${dados.preco ? `💰 ${dados.preco}` : ""}

Lista: ${dados.lista?.titulo || "Sem nome"}`;

    default:
      return "Notificação da Lista de Presentes";
  }
}
