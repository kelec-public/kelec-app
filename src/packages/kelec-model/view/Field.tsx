import {
  KeyboardTypeOptions,
  TextInput,
  TextInputProps,
  StyleSheet,
  View,
} from 'react-native';
import Text from '../../../screen/Common/CustomText';
import { spacerM, spacerS } from './Spacers';
import { subTitle } from './Titles';
import { PRIMARY_COLOUR } from '../lib/colours';
import { cardSpacing, surfaces, useSurfaceColours } from './surfaces';
import { RefObject, useState } from 'react';

type FieldTypeConfig = {
  textContentType: TextInputProps['textContentType'];
  autoComplete: TextInputProps['autoComplete'];
  keyboardType: KeyboardTypeOptions;
  isPassword: boolean;
  autoCapitalize: TextInputProps['autoCapitalize'];
};

export const FieldType = {
  Email: {
    textContentType: 'emailAddress',
    autoComplete: 'email',
    keyboardType: 'email-address',
    isPassword: false,
    autoCapitalize: 'none',
  },
  Password: {
    textContentType: 'password',
    autoComplete: 'password',
    keyboardType: 'default',
    isPassword: true,
    autoCapitalize: 'none',
  },
  Default: {
    textContentType: 'none',
    autoComplete: 'off',
    keyboardType: 'default',
    isPassword: false,
    autoCapitalize: 'sentences',
  },
} as const satisfies Record<string, FieldTypeConfig>;

type FieldProps = {
  label?: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: ((ref: RefObject<TextInput> | undefined) => void);
  fieldType?: FieldTypeConfig;
  testID?: string;
  ref?: RefObject<any>;
};

const Field = (props: FieldProps) => {
  const {
    label,
    placeholder,
    value,
    onChangeText,
    onFocus,
    fieldType = FieldType.Default,
    testID,
    ref,
  } = props;

  const colours = useSurfaceColours();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.group}>
      {label && <Text style={[subTitle, { color: colours.text }]}>{label}</Text>}
      <TextInput
        ref={ref}
        importantForAutofill="yes"
        placeholder={placeholder}
        placeholderTextColor={colours.secondaryText}
        value={value}
        onChangeText={onChangeText}
        textContentType={fieldType.textContentType}
        autoComplete={fieldType.autoComplete}
        secureTextEntry={fieldType.isPassword}
        keyboardType={fieldType.keyboardType}
        autoCapitalize={fieldType.autoCapitalize}
        testID={testID}
        onFocus={() => {
          setFocused(true);
          onFocus?.(ref);
        }}
        onBlur={() => setFocused(false)}
        style={[
          styles.input,
          { color: colours.text, backgroundColor: colours.surface },
          focused && styles.focused,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  group: { gap: spacerS },
  input: {
    ...surfaces.inset,
    minHeight: 50,
    paddingHorizontal: cardSpacing.inset,
    paddingVertical: spacerM,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  focused: { borderColor: PRIMARY_COLOUR },
});

export default Field;
