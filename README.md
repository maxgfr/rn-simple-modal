# rn-simple-modal

A zero-dependencies and lightweight modal without animation for [react-native](https://reactnative.dev/).

## Installation

```sh
yarn add rn-simple-modal
```

## Usage

```tsx
import {useState} from 'react';
import {Button, Text, View} from 'react-native';
import {SimpleModal} from 'rn-simple-modal';

export const Screen = () => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <View style={{flex: 1}}>
      <Button title="Open" onPress={() => setIsVisible(true)} />
      <SimpleModal isVisible={isVisible}>
        <View style={{backgroundColor: 'white', padding: 16}}>
          <Text>Hello</Text>
          <Button title="Close" onPress={() => setIsVisible(false)} />
        </View>
      </SimpleModal>
    </View>
  );
};
```

The modal covers its parent, not the whole screen: put it last in the root view of the screen.
