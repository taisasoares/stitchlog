import { BaseToast, type ToastConfig, type ToastConfigParams } from 'react-native-toast-message';

function wrapped(borderLeftColor: string) {
  return function WrappedToast(props: ToastConfigParams<unknown>) {
    return (
      <BaseToast
        {...props}
        style={{ borderLeftColor, height: 'auto', minHeight: 60, width: '92%', maxWidth: 480, paddingVertical: 12 }}
        text1NumberOfLines={0}
        text1Style={{ flexWrap: 'wrap', fontSize: 15, lineHeight: 21 }}
        text2NumberOfLines={0}
      />
    );
  };
}

export const toastConfig: ToastConfig = {
  success: wrapped('#69C779'),
  error: wrapped('#FE6301'),
  info: wrapped('#87CEFA'),
};
