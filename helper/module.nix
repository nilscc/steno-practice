# NixOS module: udev access to the Uni plus the helper as a user service.
{ config, lib, pkgs, ... }:
let
  cfg = config.services.uni-helper;
  page = pkgs.runCommand "steno-practice.html" { nativeBuildInputs = [ pkgs.python3 ]; } ''
    python3 ${../.}/build.py $out
  '';
in
{
  options.services.uni-helper = {
    enable = lib.mkEnableOption "raw strokes from a Javelin keyboard for the Steno practice app";
    port = lib.mkOption {
      type = lib.types.port;
      default = 8321;
      description = "Port on localhost. The hosted page only looks for the helper on 8321.";
    };
    allowOrigins = lib.mkOption {
      type = lib.types.listOf lib.types.str;
      default = [ ];
      example = [ "https://name.github.io" ];
      description = "Addresses that may read strokes besides the page the helper serves itself.";
    };
  };

  config = lib.mkIf cfg.enable {
    # Also what Chromium needs for WebHID. Must sort before 73-seat-late.rules, so not extraRules.
    services.udev.packages = [
      (pkgs.writeTextDir "lib/udev/rules.d/70-uni.rules" ''
        KERNEL=="hidraw*", ATTRS{idVendor}=="9000", TAG+="uaccess"
      '')
    ];
    systemd.user.services.uni-helper = {
      description = "Raw steno strokes for the Steno practice app";
      wantedBy = [ "default.target" ];
      serviceConfig = {
        ExecStart = lib.escapeShellArgs (
          [ "${pkgs.python3}/bin/python3" "-I" "${./uni-helper.py}" "--port" (toString cfg.port) "--page" "${page}" ]
          ++ lib.concatMap (o: [ "--allow-origin" o ]) cfg.allowOrigins
        );
        Restart = "on-failure";
        NoNewPrivileges = true;
      };
    };
  };
}
