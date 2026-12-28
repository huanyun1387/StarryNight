"""Run inside the SDK. The host owns the actual application logic."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from starry_night import StarryNight

if __name__ == "__main__":
    smoke = "--test" in sys.argv
    with StarryNight(hidden=smoke) as ui:
        ui.call("set", {"theme": "jade", "size": 100})
        ui.call("panel", {"controls": [
            {"id": "sync", "label": "云端同步", "tip": "将同步开关的状态返回给主程序。"},
            {"id": "replay", "kind": "button", "label": "重展画卷"},
            {"id": "exit", "kind": "button", "label": "阖卷而退"}
        ]})
        ui.call("watch", {"enabled": True})
        if smoke:
            ui.call("activate", {"id": "sync"})
        try:
            while True:
                event = ui.next_event(timeout=10 if smoke else None)
                if event["event"] != "control":
                    continue
                data = event["data"]
                if data["id"] == "exit":
                    break
                if data["id"] == "sync":
                    print("sync =", data["value"], flush=True)
                    if smoke:
                        assert data["value"] is True and ui.call("get")["theme"] == "jade"
                        break
                if data["id"] == "replay":
                    ui.call("action", {"name": "replay"})
        except (KeyboardInterrupt, EOFError):
            pass
