"""
SHAP explainability utilities.
"""
import numpy as np
import shap


def get_shap_values(clf, X_sample: np.ndarray, feature_names: list):
    """Return top feature contributions for a single prediction."""
    try:
        explainer = shap.TreeExplainer(clf)
        shap_vals = explainer.shap_values(X_sample)
        # shap_vals shape: (n_classes, n_samples, n_features) or (n_samples, n_features)
        if isinstance(shap_vals, list):
            # multi-class: pick predicted class
            pred_class = int(np.argmax(np.abs(shap_vals[0][0])))
            vals = shap_vals[pred_class][0]
        else:
            vals = shap_vals[0]
        contributions = {f: float(v) for f, v in zip(feature_names, vals)}
        sorted_contrib = sorted(contributions.items(), key=lambda x: abs(x[1]), reverse=True)
        return sorted_contrib[:10]
    except Exception as e:
        return [("error", str(e))]
