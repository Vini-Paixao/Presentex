import { supabase } from "@/integrations/supabase/client";

interface NotificationData {
  presente_id?: string;
  lista_id?: string;
  membro_id?: string;
}

export const notificarWhatsApp = async (
  tipo: 'presente_comprado' | 'lista_criada' | 'presente_adicionado' | 'presente_removido' | 'lista_compartilhada',
  dados: NotificationData
) => {
  const requestId = `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();
  
  try {
    console.log(`[${requestId}] [${timestamp}] 🔔 Chamando edge function notify-whatsapp:`, { tipo, dados });
    
    const { data, error } = await supabase.functions.invoke('notify-whatsapp', {
      body: {
        tipo,
        dados,
        requestId,
      },
    });

    if (error) {
      console.error(`[${requestId}] ❌ Erro ao enviar notificação WhatsApp:`, error);
      throw error;
    }

    console.log(`[${requestId}] ✅ Resposta da edge function:`, data);
    return data;
  } catch (error) {
    console.error(`[${requestId}] ❌ Exceção ao chamar edge function:`, error);
    throw error;
  }
};
