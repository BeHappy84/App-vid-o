/**
 * Version de l'interface qui tourne et présence de la clé de signature (fixées au build par
 * vite.config.ts). Servent à la mise à jour à chaud (C7) et à l'écran « À propos ».
 */
export const APP_VERSION: string = __APP_VERSION__;
export const LIVE_UPDATE_SIGNED: boolean = __LIVE_UPDATE_SIGNED__;
