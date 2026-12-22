import * as React from 'react';
import {BackHandler, StyleSheet, Text} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import type {ReactTestRendererJSON} from 'react-test-renderer';
import {SimpleModal} from '../SimpleModal';

describe('SimpleModal', () => {
  it('renders correctly', () => {
    const component = render(
      <SimpleModal isVisible={true}>
        <Text testID="text">Bonjour</Text>
      </SimpleModal>,
    );
    expect(component).toBeTruthy();
  });

  it('get value', () => {
    const component = render(
      <SimpleModal isVisible={true}>
        <Text testID="text">Bonjour</Text>
      </SimpleModal>,
    );
    const text = component.getByTestId('text');
    expect(text.props.children).toBe('Bonjour');
  });

  it('renders nothing when it is not visible', () => {
    const component = render(
      <SimpleModal isVisible={false}>
        <Text testID="text">Bonjour</Text>
      </SimpleModal>,
    );
    expect(component.queryByTestId('text')).toBeNull();
    expect(component.toJSON()).toBeNull();
  });
});

describe('SimpleModal options', () => {
  const Content = () => <Text testID="text">Bonjour</Text>;

  /** Stands for the back button of Android. */
  const pressBack = () => {
    const handlers = addEventListener.mock.calls.map(([, handler]) => handler);
    return handlers[handlers.length - 1]();
  };
  const remove = jest.fn();
  let addEventListener: jest.SpyInstance;

  beforeEach(() => {
    remove.mockClear();
    addEventListener = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockReturnValue({remove});
  });

  afterEach(() => addEventListener.mockRestore());

  it('ignores the backdrop and the back button without onRequestClose', () => {
    const component = render(
      <SimpleModal isVisible={true}>
        <Content />
      </SimpleModal>,
    );
    expect(component.queryByTestId('simple-modal-backdrop')).toBeNull();
    expect(addEventListener).not.toHaveBeenCalled();
  });

  it('asks to close when the backdrop is pressed, not the content', () => {
    const onRequestClose = jest.fn();
    const component = render(
      <SimpleModal isVisible={true} onRequestClose={onRequestClose}>
        <Content />
      </SimpleModal>,
    );
    fireEvent.press(component.getByTestId('text'));
    expect(onRequestClose).not.toHaveBeenCalled();
    fireEvent.press(component.getByTestId('simple-modal-backdrop'));
    expect(onRequestClose).toHaveBeenCalledTimes(1);
  });

  it('asks to close on the back button, only while it is visible', () => {
    const onRequestClose = jest.fn();
    const modal = (isVisible: boolean) => (
      <SimpleModal isVisible={isVisible} onRequestClose={onRequestClose}>
        <Content />
      </SimpleModal>
    );
    const component = render(modal(false));
    expect(addEventListener).not.toHaveBeenCalled();

    component.rerender(modal(true));
    expect(pressBack()).toBe(true);
    expect(onRequestClose).toHaveBeenCalledTimes(1);

    component.rerender(modal(false));
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('keeps VoiceOver in the modal, and closes on its escape gesture', () => {
    const onRequestClose = jest.fn();
    const component = render(
      <SimpleModal isVisible={true} onRequestClose={onRequestClose}>
        <Content />
      </SimpleModal>,
    );
    const backdrop = component.toJSON() as ReactTestRendererJSON;
    expect(backdrop.props.accessibilityViewIsModal).toBe(true);
    backdrop.props.onAccessibilityEscape();
    expect(onRequestClose).toHaveBeenCalledTimes(1);
  });

  it('applies the style on top of its own', () => {
    const component = render(
      <SimpleModal isVisible={true} style={{justifyContent: 'flex-end'}}>
        <Content />
      </SimpleModal>,
    );
    const backdrop = component.toJSON() as ReactTestRendererJSON;
    expect(StyleSheet.flatten(backdrop.props.style)).toMatchObject({
      alignItems: 'center',
      justifyContent: 'flex-end',
      position: 'absolute',
    });
  });
});
