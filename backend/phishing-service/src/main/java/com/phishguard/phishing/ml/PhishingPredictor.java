package com.phishguard.phishing.ml;

/**
 * Step 2 of the pipeline: Feature Vector -> Prediction / Risk Scoring -> Classification.
 *
 * This interface is the seam for swapping in a real trained model later
 * (e.g. a call out to a scikit-learn / TensorFlow model served behind a
 * Python microservice, or a locally loaded ONNX model). Everything above
 * this interface (controller, service, history integration) is agnostic
 * to how the prediction is actually produced.
 */
public interface PhishingPredictor {
    PredictionResult predict(UrlFeatures features);
}
