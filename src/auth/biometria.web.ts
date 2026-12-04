// Web: sem bloqueio biométrico (passkey fica como gap documentado).
export const biometriaDisponivel = async () => false;
export const bloqueioAtivo = async () => false;
export const definirBloqueio = async (_v: boolean): Promise<void> => {};
export const desbloquear = async () => true;
