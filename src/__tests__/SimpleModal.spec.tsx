import * as React from 'react';
import {BackHandler, StyleSheet, Text} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {readFileSync} from 'fs';
import {create} from 'react-test-renderer';
import type {
  ReactTestRendererJSON,
  TestRendererOptions,
} from 'react-test-renderer';
import * as ts from 'typescript';
import {compileFunction} from 'vm';
import {SimpleModal} from '../SimpleModal';

describe('SimpleModal', () => {
  it('renders correctly', () => {
    const component = render(
      <SimpleModal isVisible={true}>
        <Text testID="text">Bonjour</Text>
      </SimpleModal>,
    );
    const backdrop = component.toJSON() as ReactTestRendererJSON;
    expect(StyleSheet.flatten(backdrop.props.style)).toMatchObject({
      position: 'absolute',
      zIndex: 100,
    });
    expect(component.getByText('Bonjour')).toBeVisible();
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

  it('does not call back for a render that React dropped', () => {
    const onCloseA = jest.fn();
    const onCloseB = jest.fn();
    const never = new Promise(() => {});
    let rendered = '';
    const Suspend = ({document}: {document: string}) => {
      rendered = document;
      if (document === 'B') {
        throw never;
      }
      return null;
    };
    const screen = (document: string, onRequestClose: () => void) => (
      <React.Suspense fallback={null}>
        <SimpleModal isVisible={true} onRequestClose={onRequestClose}>
          <Text>{document}</Text>
        </SimpleModal>
        <Suspend document={document} />
      </React.Suspense>
    );
    const options = {
      unstable_isConcurrent: true,
    } as unknown as TestRendererOptions;
    let root!: ReturnType<typeof create>;
    act(() => {
      root = create(screen('A', onCloseA), options);
    });
    act(() => {
      React.startTransition(() => root.update(screen('B', onCloseB)));
    });
    expect(rendered).toBe('B');
    expect(root.root.findByType(Text).props.children).toBe('A');

    pressBack();
    expect(onCloseB).not.toHaveBeenCalled();
    expect(onCloseA).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });

  it('closes the modal in front on the back button', () => {
    const onClose = {front: jest.fn(), behind: jest.fn(), last: jest.fn()};
    const screen = (shown: string[]) => (
      <>
        <SimpleModal
          isVisible={shown.includes('front')}
          onRequestClose={onClose.front}
          style={{zIndex: 200}}>
          <Content />
        </SimpleModal>
        <SimpleModal
          isVisible={shown.includes('behind')}
          onRequestClose={onClose.behind}>
          <Content />
        </SimpleModal>
        <SimpleModal
          isVisible={shown.includes('last')}
          onRequestClose={onClose.last}>
          <Content />
        </SimpleModal>
      </>
    );
    const counts = () => Object.values(onClose).map(fn => fn.mock.calls.length);

    const component = render(screen(['front']));
    component.rerender(screen(['front', 'behind']));
    expect(pressBack()).toBe(true);
    expect(counts()).toEqual([1, 0, 0]);

    // The same zIndex: the last shown
    component.rerender(screen(['last']));
    component.rerender(screen(['last', 'behind']));
    pressBack();
    expect(counts()).toEqual([1, 1, 0]);
    component.rerender(screen(['last']));
    pressBack();
    expect(counts()).toEqual([1, 1, 1]);
  });

  it('closes nothing on the back button behind a modal that cannot be closed', () => {
    const onClose = jest.fn();
    const screen = (isFrontShown: boolean) => (
      <>
        <SimpleModal isVisible={true} onRequestClose={onClose}>
          <Content />
        </SimpleModal>
        <SimpleModal isVisible={isFrontShown}>
          <Content />
        </SimpleModal>
      </>
    );
    const component = render(screen(false));
    component.rerender(screen(true));
    expect(pressBack()).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    component.rerender(screen(false));
    pressBack();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the order of the modals when one could not be closed for a while', () => {
    const onClose = {behind: jest.fn(), front: jest.fn()};
    const screen = (isBusy: boolean, isFrontShown = true) => (
      <>
        <SimpleModal
          isVisible={true}
          onRequestClose={isBusy ? undefined : onClose.behind}>
          <Content />
        </SimpleModal>
        <SimpleModal isVisible={isFrontShown} onRequestClose={onClose.front}>
          <Content />
        </SimpleModal>
      </>
    );
    const component = render(screen(false, false));
    component.rerender(screen(false));
    component.rerender(screen(true));
    component.rerender(screen(false));
    expect(pressBack()).toBe(true);
    expect(onClose.behind).not.toHaveBeenCalled();
    expect(onClose.front).toHaveBeenCalledTimes(1);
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

describe('README', () => {
  it('gives an example that works as written', () => {
    const [, example] = /```tsx\n([^]*?)```/.exec(
      readFileSync('README.md', 'utf8'),
    )!;
    // The options of this repository: JSX becomes React.createElement
    const {config} = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
    const {outputText} = ts.transpileModule(example, {
      compilerOptions: {
        jsx: ts.JsxEmit.React,
        module: ts.ModuleKind.CommonJS,
      },
    });
    expect(config.compilerOptions.jsx).toBe('react');
    const modules: Record<string, unknown> = {
      react: React,
      'react-native': require('react-native'),
      'rn-simple-modal': {SimpleModal},
    };
    const exported: {Screen?: React.ComponentType} = {};
    compileFunction(outputText, ['require', 'exports'])(
      (name: string) => modules[name],
      exported,
    );
    const Screen = exported.Screen!;

    const component = render(<Screen />);
    expect(component.queryByText('Hello')).toBeNull();
    fireEvent.press(component.getByText('Open'));
    expect(component.getByText('Hello')).toBeVisible();
    fireEvent.press(component.getByTestId('simple-modal-backdrop'));
    expect(component.queryByText('Hello')).toBeNull();
    fireEvent.press(component.getByText('Open'));
    fireEvent.press(component.getByText('Close'));
    expect(component.queryByText('Hello')).toBeNull();
  });
});
