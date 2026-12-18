import Toast from 'react-native-toast-message';

export const notify = {
  success: (text: string) => Toast.show({ type: 'success', text1: text }),
  error: (text: string) => Toast.show({ type: 'error', text1: text, visibilityTime: 6000 }),
  info: (text: string) => Toast.show({ type: 'info', text1: text }),
  warning: (text: string) => Toast.show({ type: 'info', text1: text }),
};
