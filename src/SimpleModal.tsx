import * as React from 'react';
import {
  BackHandler,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

export type SimpleModalProps = {
  isVisible: boolean;
  children: React.ReactNode;
  /**
   * Called when the user presses outside of the content, presses the back button
   * of Android, or makes the escape gesture of VoiceOver on iOS. Without it, none
   * of them does anything for the modal.
   */
  onRequestClose?: () => void;
  /** Style of the backdrop, which also places the content. */
  style?: StyleProp<ViewStyle>;
};

export const SimpleModal = ({
  isVisible,
  children,
  onRequestClose,
  style,
}: SimpleModalProps): React.ReactElement => {
  const onRequestCloseRef = React.useRef(onRequestClose);
  onRequestCloseRef.current = onRequestClose;
  const isClosable = isVisible && onRequestClose !== undefined;

  React.useEffect(() => {
    if (!isClosable) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onRequestCloseRef.current?.();
        // Handled: the screen behind must not go back too
        return true;
      },
    );
    return () => subscription.remove();
  }, [isClosable]);

  return (
    <>
      {isVisible && (
        <View
          // iOS: VoiceOver stays in the modal, and its escape gesture closes it
          accessibilityViewIsModal={true}
          onAccessibilityEscape={onRequestClose}
          style={[styles.container, style]}>
          {onRequestClose && (
            // Not an accessible element: screen readers use the content
            <Pressable
              accessible={false}
              onPress={onRequestClose}
              style={StyleSheet.absoluteFill}
              testID="simple-modal-backdrop"
            />
          )}
          {children}
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
