"""
AegisGraph — Permit-to-Work (PTW) Manager
Classifies work permits and enforces interlock logic.
"""


class PTWManager:
    """Static utility for permit classification and interlock enforcement."""

    PERMIT_TYPES = {
        "HOT":      {"modifier": 1.5, "keywords": ["HOT", "WELD", "GRIND", "FLAME"]},
        "CONFINED": {"modifier": 1.5, "keywords": ["CONF", "CLR", "VESSEL"]},
        "COLD":     {"modifier": 1.0, "keywords": ["COLD", "MNT", "LUBE"]},
    }

    @staticmethod
    def classify_permit(permit_code: str) -> str:
        upper = permit_code.upper()
        for ptype, cfg in PTWManager.PERMIT_TYPES.items():
            for keyword in cfg["keywords"]:
                if keyword in upper:
                    return ptype
        return "COLD"

    @staticmethod
    def get_modifier(permits: list[str]) -> float:
        if not permits:
            return 0.5  # Idle
        best = 1.0
        for p in permits:
            ptype = PTWManager.classify_permit(p)
            mod   = PTWManager.PERMIT_TYPES.get(ptype, {}).get("modifier", 1.0)
            best  = max(best, mod)
        return best

    @staticmethod
    def compute_interlocks(nodes: list[dict]) -> list[dict]:
        """Generate interlock actions for all nodes based on signal status."""
        interlocks = []
        for node in nodes:
            nid    = node["node_id"]
            rts    = node["real_time_state"]
            status = rts["signal_status"]

            if status == "Warning":
                interlocks.append({
                    "node_id": nid,
                    "type":    "SOFT_INTERLOCK",
                    "action":  "PERMITS_LOCKED",
                    "message": f"New permits locked for {nid}",
                })

            elif status == "Alert":
                if rts["active_permits"]:
                    interlocks.append({
                        "node_id":         nid,
                        "type":            "HARD_INTERLOCK",
                        "action":          "PERMITS_REVOKED",
                        "message":         f"All active permits REVOKED for {nid}",
                        "revoked_permits": list(rts["active_permits"]),
                    })
                interlocks.append({
                    "node_id": nid,
                    "type":    "HARD_INTERLOCK",
                    "action":  "EVACUATION_SIGNAL",
                    "message": f"EVACUATION triggered for {nid}",
                })
                interlocks.append({
                    "node_id": nid,
                    "type":    "HARD_INTERLOCK",
                    "action":  "EMERGENCY_ISOLATION",
                    "message": f"Emergency isolation commanded for {nid}",
                })

        return interlocks
