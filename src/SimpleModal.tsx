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

type OpenModal = Pick<SimpleModalProps, 'onRequestClose' | 'style'>;

/** The modals on screen, the last shown at the end. */
const openModals: OpenModal[] = [];

const getZIndex = ({style}: OpenModal): number =>
  StyleSheet.flatten([styles.container, style]).zIndex ?? 0;

/**
 * Of the modals that can be closed, the one that covers the others: highest
 * `zIndex`, then last shown.
 */
const getFrontModal = (): OpenModal | undefined =>
  openModals
    .filter(({onRequestClose}) => onRequestClose !== undefined)
    .reduce<OpenModal | undefined>(
      (front, modal) =>
        !front || getZIndex(modal) >= getZIndex(front) ? modal : front,
      undefined,
    );

export const SimpleModal = ({
  isVisible,
  children,
  onRequestClose,
  style,
}: SimpleModalProps): React.ReactElement => {
  const modal = React.useRef<OpenModal>({}).current;
  const isClosable = isVisible && onRequestClose !== undefined;

  // Not while rendering: React may drop a render, and keep the former one shown
  React.useLayoutEffect(() => {
    modal.onRequestClose = onRequestClose;
    modal.style = style;
  });

  // Apart from `isClosable`: a modal that cannot be closed keeps its place
  React.useEffect(() => {
    if (!isVisible) {
      return;
    }
    openModals.push(modal);
    return () => {
      openModals.splice(openModals.indexOf(modal), 1);
    };
  }, [isVisible, modal]);

  React.useEffect(() => {
    if (!isClosable) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        // Android asks the last modal shown, which may be behind another one
        getFrontModal()?.onRequestClose?.();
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
