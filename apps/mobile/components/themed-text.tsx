import { Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

const TYPE_CLASSES: Record<NonNullable<ThemedTextProps['type']>, string> = {
  default:         'text-base leading-6',
  defaultSemiBold: 'text-base leading-6 font-semibold',
  title:           'text-[32px] font-bold leading-8',
  subtitle:        'text-xl font-bold',
  link:            'text-base leading-[30px]',
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const themeColor = useThemeColor({ light: lightColor, dark: darkColor }, 'text');
  const color = type === 'link' ? '#0a7ea4' : themeColor;

  return (
    <Text
      className={TYPE_CLASSES[type]}
      style={[{ color }, style]}
      {...rest}
    />
  );
}
