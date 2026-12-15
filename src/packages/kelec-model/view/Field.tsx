import {
  KeyboardTypeOptions,
  Pressable,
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
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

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
  /** Textes d'accessibilité du bouton œil (champs mot de passe), déjà traduits. */
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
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
    showPasswordLabel,
    hidePasswordLabel,
  } = props;

  const colours = useSurfaceColours();
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = fieldType.isPassword;
  return (
    <View style={styles.group}>
      {label && <Text style={[subTitle, { color: colours.text }]}>{label}</Text>}
      <View>
        <TextInput
          ref={ref}
          importantForAutofill="yes"
          placeholder={placeholder}
          placeholderTextColor={colours.secondaryText}
          value={value}
          onChangeText={onChangeText}
          textContentType={fieldType.textContentType}
          autoComplete={fieldType.autoComplete}
          secureTextEntry={isPassword && !passwordVisible}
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
            isPassword && styles.inputWithToggle,
          ]}
        />
        {isPassword && (
          <Pressable
            testID={testID ? `${testID}VisibilityToggle` : undefined}
            onPress={() => setPasswordVisible(visible => !visible)}
            hitSlop={spacerS}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? hidePasswordLabel : showPasswordLabel}
            style={styles.toggle}
          >
            <Icon
              name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={22}
              color={colours.secondaryText}
            />
          </Pressable>
        )}
      </View>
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
  inputWithToggle: { paddingRight: cardSpacing.inset + 22 + spacerM },
  toggle: {
    position: 'absolute',
    right: cardSpacing.inset,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});

export default Field;
