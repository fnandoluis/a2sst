import { useState, useEffect } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, CheckCircle2, Loader2 } from 'lucide-react';
import { format, parseISO, isBefore, isToday, subDays } from 'date-fns';
import { supabase, type Alerta } from '@/lib/supabase';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';

export function Alertas() {
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchAlertas();
  }, []);

  async function fetchAlertas() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('alertas_cobranca')
        .select(`
          *,
          faturas (
            id,
            valor,
            data_vencimento,
            contratos (
              descricao,
              empresas (nome)
            )
          )
        `)
        .order('enviado_em', { ascending: false });

      if (error) throw error;
      setAlertas(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar alertas');
    } finally {
      setLoading(false);
    }
  }

  // Simula a lógica do Cron Job no Frontend
  async function processarAlertas() {
    try {
      setProcessing(true);
      toast.info('A verificar faturas...');

      // 1. Buscar faturas em aberto
      const { data: faturas, error } = await supabase
        .from('faturas')
        .select('*')
        .eq('status', 'aberta');

      if (error) throw error;
      if (!faturas || faturas.length === 0) {
        toast.info('Nenhuma fatura em aberto para verificar.');
        return;
      }

      let novosAlertas = 0;
      const hoje = new Date();

      for (const fatura of faturas) {
        const vencimento = parseISO(fatura.data_vencimento);
        let tipoAlerta: 'antes_vencimento' | 'no_vencimento' | 'atraso' | null = null;

        // Regras de Alerta
        if (isBefore(vencimento, hoje) && !isToday(vencimento)) {
          tipoAlerta = 'atraso';
        } else if (isToday(vencimento)) {
          tipoAlerta = 'no_vencimento';
        } else if (isToday(subDays(vencimento, 3))) { // 3 dias antes
          tipoAlerta = 'antes_vencimento';
        }

        if (tipoAlerta) {
          // Verificar se já existe alerta deste tipo para esta fatura
          const { data: existente } = await supabase
            .from('alertas_cobranca')
            .select('id')
            .eq('fatura_id', fatura.id)
            .eq('tipo_alerta', tipoAlerta)
            .single();

          if (!existente) {
            await supabase.from('alertas_cobranca').insert({
              fatura_id: fatura.id,
              tipo_alerta: tipoAlerta,
              enviado_via: 'sistema',
              enviado_em: new Date().toISOString()
            });
            
            // Se estiver atrasada, atualizar status da fatura também
            if (tipoAlerta === 'atraso') {
              await supabase.from('faturas').update({ status: 'atrasada' }).eq('id', fatura.id);
            }

            novosAlertas++;
          }
        }
      }

      if (novosAlertas > 0) {
        toast.success(`${novosAlertas} novos alertas gerados!`);
        fetchAlertas();
      } else {
        toast.info('Todos os alertas já estão atualizados.');
      }

    } catch (error) {
      console.error(error);
      toast.error('Erro ao processar alertas');
    } finally {
      setProcessing(false);
    }
  }

  const getMessage = (alerta: Alerta) => {
    const empresa = alerta.faturas?.contratos?.empresas?.nome || 'Cliente Desconhecido';
    const valor = alerta.faturas?.valor ? formatCurrency(alerta.faturas.valor) : '';
    
    switch (alerta.tipo_alerta) {
      case 'atraso': return `Fatura de ${valor} da empresa ${empresa} está em atraso!`;
      case 'no_vencimento': return `Fatura de ${valor} da empresa ${empresa} vence hoje.`;
      case 'antes_vencimento': return `Lembrete: Fatura de ${empresa} vence em breve.`;
      default: return 'Alerta de cobrança.';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Central de Alertas</h2>
          <p className="text-slate-500">Notificações automáticas de cobrança.</p>
        </div>
        <Button onClick={processarAlertas} disabled={processing}>
          {processing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Processar Agora
        </Button>
      </div>

      <div className="grid gap-4">
        {loading ? (
           <div className="text-center py-12">
             <Loader2 className="h-8 w-8 animate-spin mx-auto text-slate-400" />
           </div>
        ) : alertas.length === 0 ? (
          <div className="text-center py-12 text-slate-500 border-2 border-dashed rounded-lg">
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-500 mb-3" />
            <p className="text-lg font-medium">Tudo em dia!</p>
            <p>Nenhum alerta de cobrança pendente.</p>
          </div>
        ) : (
          alertas.map((alerta) => (
            <Card key={alerta.id} className={`border-l-4 ${alerta.tipo_alerta === 'atraso' ? 'border-l-red-500' : 'border-l-amber-500'}`}>
              <CardContent className="flex items-center p-6">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center mr-4 ${alerta.tipo_alerta === 'atraso' ? 'bg-red-100' : 'bg-amber-100'}`}>
                  <AlertTriangle className={`h-5 w-5 ${alerta.tipo_alerta === 'atraso' ? 'text-red-600' : 'text-amber-600'}`} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-900">{alerta.faturas?.contratos?.empresas?.nome}</h4>
                  <p className="text-sm text-slate-600">{getMessage(alerta)}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Gerado em: {format(parseISO(alerta.enviado_em), 'dd/MM/yyyy HH:mm')}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-medium px-2 py-1 rounded uppercase ${
                    alerta.tipo_alerta === 'atraso' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {alerta.tipo_alerta.replace('_', ' ')}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
