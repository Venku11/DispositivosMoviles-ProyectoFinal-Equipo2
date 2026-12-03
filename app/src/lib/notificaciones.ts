// Registro del celular para recibir notificaciones push de eventos.
// Importante: en Android, Expo Go ya no recibe notificaciones push; hace falta
// una "development build" (npx eas-cli build --profile development).
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let tokenActual: string | null = null;

/**
 * Pide permiso, obtiene el token de Expo y lo guarda en Supabase.
 * Devuelve el token, o null si no se puede (emulador, Expo Go, permiso negado).
 * Nunca lanza error: las notificaciones son un extra y no deben romper la app.
 */
export async function activarNotificaciones(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null;
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient && Platform.OS === 'android') {
      return null; // Expo Go en Android no admite push
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('eventos', {
        name: 'Eventos del campus',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const actual = await Notifications.getPermissionsAsync();
    let concedido = actual.granted;
    if (!concedido) concedido = (await Notifications.requestPermissionsAsync()).granted;
    if (!concedido) return null;

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('[notificaciones] Falta el projectId de EAS: ejecuta "npx eas-cli init" en app/.');
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.dispositivos.registrar(token, Platform.OS === 'ios' ? 'ios' : 'android');
    tokenActual = token;
    return token;
  } catch (e) {
    console.warn('[notificaciones] No se pudieron activar:', e);
    return null;
  }
}

/** Llamar antes de cerrar sesión, para que este celular deje de recibir avisos. */
export async function desactivarNotificaciones(): Promise<void> {
  if (!tokenActual) return;
  try {
    await api.dispositivos.quitar(tokenActual);
  } catch {
    /* sin conexión: no pasa nada */
  }
  tokenActual = null;
}
