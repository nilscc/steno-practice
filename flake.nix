{
  description = "Steno practice app for Lapwing theory, with raw strokes from Javelin keyboards";
  outputs = { self }: {
    nixosModules.default = ./helper/module.nix;
  };
}
