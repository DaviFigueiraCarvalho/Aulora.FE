// Web: NENHUM dado de aluno persiste no navegador (sem cache offline); só memória. Nada a cifrar nem apagar.
export const DIAS_SEM_SINCRONIZAR = 14;
export const abrirBancoCifrado = async (): Promise<never> => { throw new Error("Cache offline não existe no web."); };
export const marcarSincronizado = async (_agora?: number): Promise<void> => {};
export const apagarCacheLocal = async (): Promise<void> => {};
export const apagarSeVencido = async (_agora?: number): Promise<boolean> => false;
