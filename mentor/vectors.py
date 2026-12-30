"""Corpus-trained latent semantic embeddings with a portable query projection."""
import base64
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
from threadpoolctl import threadpool_limits

def encode(array):
    return base64.b64encode(array.tobytes(order='C')).decode('ascii')

def embed(rows):
    tf=TfidfVectorizer(token_pattern=r'[a-z0-9]{2,}',stop_words='english',binary=True,
                       min_df=2 if len(rows)>100 else 1,max_features=12000,dtype=np.float32)
    documents=tf.fit_transform([title+' '+body for _,title,body,_ in rows])
    model=TruncatedSVD(n_components=min(192,*documents.shape),n_iter=6,random_state=42)
    with threadpool_limits(limits=3):
        vectors=normalize(model.fit_transform(documents))
    # Combine inverse document frequency with the projection for client queries.
    projection=model.components_.T*tf.idf_[:,None]
    scales=np.maximum(abs(projection).max(axis=1),1e-10)/127
    quantized=np.rint(projection/scales[:,None]).astype('int8')
    print('LSA',vectors.shape,'vocabulary',len(scales))
    return dict(dim=vectors.shape[1],vocab=tf.get_feature_names_out().tolist(),
                scales=encode(scales.astype('<f4')),projection=encode(quantized),
                documents=encode(np.rint(127*vectors).astype('int8')))
