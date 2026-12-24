# rn-simple-modal

A zero-dependencies and lightweight modal without animation for [react-native](https://reactnative.dev/).

## Installation

```sh
yarn add rn-simple-modal
```

It needs React 16.8 or later, for Hooks, and React Native 0.63 or later, for `Pressable`.

## Usage

```tsx
import * as React from 'react';
import {Button, Text, View} from 'react-native';
import {SimpleModal} from 'rn-simple-modal';

export const Screen = () => {
  const [isVisible, setIsVisible] = React.useState(false);

  return (
    <View style={{flex: 1}}>
      <Button title="Open" onPress={() => setIsVisible(true)} />
      <SimpleModal
        isVisible={isVisible}
        onRequestClose={() => setIsVisible(false)}>
        <View style={{backgroundColor: 'white', padding: 16}}>
          <Text>Hello</Text>
          <Button title="Close" onPress={() => setIsVisible(false)} />
        </View>
      </SimpleModal>
    </View>
  );
};
```

The modal covers its parent, not the whole screen: put it last in the root view of the screen. On iOS, VoiceOver then ignores the other children of that view while the modal is shown.

When several modals are shown, the back button of Android closes the one with the highest `zIndex` in its `style` (100 by default), then the last shown. If that one has no `onRequestClose`, the button closes none of them.

### Props

| Prop             | Type                   | Description                                                                                                                                                                                           |
| ---------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isVisible`      | `boolean`              | Whether the modal is shown.                                                                                                                                                                           |
| `children`       | `ReactNode`            | The content.                                                                                                                                                                                          |
| `onRequestClose` | `() => void`           | Optional. Called when the user presses outside of the content, presses the back button of Android, or makes the VoiceOver escape gesture on iOS. Without it, the modal does not react to any of them. |
| `style`          | `StyleProp<ViewStyle>` | Optional. Style of the backdrop, which also places the content: `{justifyContent: 'flex-end'}` puts it at the bottom.                                                                                 |

## License

[MIT](LICENSE)
