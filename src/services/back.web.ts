// A prévia web não tem o botão "voltar" do Android.
export function useAndroidBack(_onBack: () => boolean) {}
export function confirmDiscard(_dirty: boolean, discard: () => void) { discard(); }
