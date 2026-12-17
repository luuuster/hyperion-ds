// Ícones próprios: o construtor do Lucide (desenhe pelas regras dele); a
// conferência das regras (checkIconSvg) está mais abaixo
export { createLucideIcon as createIcon } from "lucide-react";
export { Alert, type AlertProps, alertVariants } from "./components/alert.tsx";
export { AppBar, type AppBarProps, appBarVariants } from "./components/app-bar.tsx";
export * from "./components/autocomplete.tsx";
export * from "./components/avatar.tsx";
export * from "./components/avatar-styles.ts";
export { BackLink, type BackLinkProps, backLinkVariants } from "./components/back-link.tsx";
export { Backdrop, type BackdropProps, type BrandId } from "./components/backdrop.tsx";
export { Badge, type BadgeProps, badgeVariants } from "./components/badge.tsx";
export {
  BottomNavigation,
  type BottomNavigationItem,
  type BottomNavigationProps,
  bottomNavigationVariants,
} from "./components/bottom-navigation.tsx";
export * from "./components/breadcrumb.tsx";
export { Button, type ButtonProps } from "./components/button.tsx";
export { buttonVariants } from "./components/button-styles.ts";
export {
  Calendar,
  type CalendarLocale,
  type CalendarMatcher,
  type CalendarProps,
} from "./components/calendar.tsx";
export { Card, type CardProps, cardLinkClassName, cardVariants } from "./components/card.tsx";
export { Carousel, type CarouselProps } from "./components/carousel.tsx";
export * from "./components/carousel-styles.ts";
export { Chapter, type ChapterProps } from "./components/chapter.tsx";
export { CodeField, type CodeFieldProps } from "./components/code-field.tsx";
// ColorFieldTexts: os textos do seletor, para quem escreve os de outro idioma
// na prop `texts` com o tipo conferido
export {
  ColorField,
  type ColorFieldProps,
  type ColorFieldTexts,
} from "./components/color-field.tsx";
export {
  Container,
  type ContainerProps,
  containerVariants,
  Section,
  type SectionProps,
  sectionVariants,
} from "./components/container.tsx";
export {
  DeviceFrame,
  type DeviceFrameProps,
  deviceFrameVariants,
} from "./components/device-frame.tsx";
export {
  Dialog,
  DialogClose,
  type DialogCloseProps,
  DialogContent,
  type DialogContentProps,
  type DialogProps,
  DialogTrigger,
  type DialogTriggerProps,
} from "./components/dialog.tsx";
export * from "./components/dialog-styles.ts";
export {
  Disclosure,
  type DisclosureProps,
  disclosureVariants,
} from "./components/disclosure.tsx";
export * from "./components/drawer.tsx";
export * from "./components/drawer-styles.ts";
export {
  Checkbox,
  CheckboxGroup,
  type CheckboxGroupProps,
  type CheckboxProps,
  fieldControlVariants,
  Input,
  type InputProps,
  Switch,
  type SwitchProps,
  Textarea,
  type TextareaProps,
  TextField,
  type TextFieldProps,
} from "./components/field.tsx";
// ControlSize e ControlTone: o tamanho e o tom comuns aos controles de
// formulário (NumberField, CodeField e Slider usam os mesmos valores). Saem
// do pacote para quem monta um controle próprio falar a mesma língua.
export {
  type ControlSize,
  type ControlTone,
  FieldDescription,
  type FieldDescriptionProps,
  FieldError,
  type FieldErrorProps,
  FieldLabel,
  type FieldLabelProps,
  type FieldTextProps,
  useFieldIds,
} from "./components/field-parts.tsx";
export * from "./components/file-upload.tsx";
export * from "./components/file-upload-styles.ts";
export {
  Header,
  type HeaderLink,
  type HeaderProps,
  headerVariants,
} from "./components/header.tsx";
export {
  Icon,
  type IconName,
  type IconProps,
  iconNames,
  icons,
  iconVariants,
  isIconName,
} from "./components/icon.tsx";
export { InfoTip, type InfoTipProps } from "./components/info-tip.tsx";
export { Kbd, type KbdProps, kbdVariants } from "./components/kbd.tsx";
export { linkVariants, TextLink, type TextLinkProps } from "./components/link.tsx";
export { Marquee, type MarqueeItem, type MarqueeProps } from "./components/marquee.tsx";
export {
  Menu,
  MenuContent,
  type MenuContentProps,
  MenuItem,
  type MenuItemProps,
  type MenuProps,
  MenuSeparator,
  type MenuSeparatorProps,
  MenuTrigger,
  type MenuTriggerProps,
} from "./components/menu.tsx";
export { type Mode, ModeToggle, type ModeToggleProps, useMode } from "./components/mode-toggle.tsx";
export { NumberField, type NumberFieldProps } from "./components/number-field.tsx";
export * from "./components/pagination.tsx";
export { PasswordField, type PasswordFieldProps } from "./components/password-field.tsx";
export { PauseButton, type PauseButtonProps } from "./components/pause-button.tsx";
export * from "./components/progress.tsx";
export * from "./components/progress-styles.ts";
export { RadioGroup, type RadioGroupProps, type RadioOption } from "./components/radio.tsx";
export { Rating, type RatingProps, ratingVariants } from "./components/rating.tsx";
export {
  Reel,
  ReelItem,
  type ReelItemProps,
  type ReelProps,
} from "./components/reel.tsx";
export * from "./components/reel-styles.ts";
export { Select, type SelectOption, type SelectProps } from "./components/select.tsx";
export { Skeleton, type SkeletonProps, skeletonVariants } from "./components/skeleton.tsx";
export { SkipLink, type SkipLinkProps } from "./components/skip-link.tsx";
export {
  Slider,
  type SliderProps,
  type SliderSize,
  type SliderTone,
} from "./components/slider.tsx";
export { Spinner, type SpinnerProps, spinnerVariants } from "./components/spinner.tsx";
export * from "./components/stepper.tsx";
export * from "./components/table.tsx";
export * from "./components/table-styles.ts";
export {
  Tab,
  type TabProps,
  Tabs,
  TabsList,
  type TabsListProps,
  TabsPanel,
  type TabsPanelProps,
  type TabsProps,
} from "./components/tabs.tsx";
export {
  type ToastManager,
  type ToastOptions,
  ToastProvider,
  type ToastProviderProps,
  type ToastType,
  useToast,
} from "./components/toast.tsx";
export { ToggleButton, type ToggleButtonProps } from "./components/toggle-button.tsx";
export {
  ToggleChip,
  ToggleChipChoice,
  type ToggleChipChoiceProps,
  ToggleChipGroup,
  type ToggleChipGroupProps,
  type ToggleChipOption,
  type ToggleChipProps,
} from "./components/toggle-chip.tsx";
export * from "./components/toggle-chip-styles.ts";
export {
  Tooltip,
  type TooltipProps,
  TooltipProvider,
  type TooltipProviderProps,
} from "./components/tooltip.tsx";
export {
  Eyebrow,
  type EyebrowProps,
  Heading,
  type HeadingProps,
  headingVariants,
  Text,
  type TextProps,
  textVariants,
} from "./components/typography.tsx";
// A lista dos nomes dos componentes (para contar ou montar um índice, como a
// documentação faz) e o conferidor de um ícone desenhado à mão pelas regras
// do Hyperion (grade de 24, traço, cantos), para quem desenha ícones próprios.
// Não são componentes: ficam aqui por serem úteis a quem estende o sistema.
export { componentNames } from "./components-list.ts";
export { checkIconSvg, type IconCheck } from "./icons/validate.ts";
export { cn } from "./lib/cn.ts";
// o resto da página fica inerte enquanto uma camada modal feita direto na Base UI
// está aberta (a janela e a gaveta do Hyperion já usam)
export { useInertOutside } from "./lib/inert-outside.ts";
export { inheritTheme } from "./lib/inherit-theme.ts";
export {
  legacyModeStorageKey,
  modeScript,
  modeStorageKey,
  preferredMode,
  storedMode,
} from "./lib/mode.ts";
export { TextWrap } from "./lib/text-wrap.tsx";
export { useScrollable } from "./lib/use-scrollable.ts";
