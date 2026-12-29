"""Reproduce the December 2026 extension from Pew ATP W15.sav.
Usage: python analysis.py 'ATP W15.sav' [results.json]
Requires numpy, pandas, scipy, scikit-learn, pyreadstat.
Outputs aggregate results only. No respondent-level data exported.
"""
import json, sys
import numpy as np
import pandas as pd
import pyreadstat
from scipy.special import expit
from scipy.stats import norm
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, brier_score_loss

source = sys.argv[1] if len(sys.argv)>1 else 'ATP W15.sav'
out = sys.argv[2] if len(sys.argv)>2 else 'results.json'
D, meta = pyreadstat.read_sav(source, apply_value_formats=False)
W='WEIGHT_FORM_W15'
assert len(D)==4726 and D[W].notna().all() and (D[W]>0).all()
def rate(frame, condition):
    return float(100*np.sum(frame[W]*condition)/frame[W].sum())
def dist(var, codes):
    return [{'label':label,'pct':rate(D,D[var].isin(vals))} for label,vals in codes]
overall = {
 'awareness':dist('STR1_W15',[('Never heard of it',[3]),('A little',[2]),('A lot',[1]),('No answer',[4])]),
 'personal':dist('STR2_W15',[('Definitely want',[1]),('Probably want',[2]),('Probably not',[3]),('Definitely not',[4]),('No answer',[5])]),
 'perceived':dist('STR3_W15',[('Most would want',[1]),('Most would not',[2]),('No answer',[3])]),
 'moral':dist('STR7_W15',[('Acceptable',[1]),('Unacceptable',[2]),('Unsure',[3]),('No answer',[4])]),
 'natural':dist('STR5_W15',[('Similar to other enhancements',[1]),('Crosses an ethical boundary',[2]),('No answer',[3])]),
 'change':dist('STR10_W15',[('A great deal',[1]),('Some',[2]),('Not too much',[3]),('Not at all',[4]),('No answer',[5])])
}
risks=[]
for vv,label in [('STR6C_W15','Use before health effects are understood'),('STR6E_W15','Increased inequality'),('STR6B_W15','Users feel superior'),('STR6D_W15','Increased self-confidence'),('STR6A_W15','Improved work productivity'),('STR6F_W15','Innovation and problem-solving')]:
    risks.append({'label':label,'likely':rate(D,D[vv]==1),'unlikely':rate(D,D[vv]==2),'no_answer':rate(D,D[vv]==3)})
# Answered-only for comparisons and prediction.
A=D[D.STR2_W15.isin([1,2,3,4])].copy()
A['want']=A.STR2_W15.isin([1,2]).astype(int)
mapping={
 'Religious commitment':('F_RELCOM3CAT_FINAL',[(3,'Low'),(2,'Medium'),(1,'High')]),
 'Moral judgment':('STR7_W15',[(1,'Acceptable'),(3,'Unsure'),(2,'Unacceptable')]),
 'Age':('F_AGECAT_FINAL',[(1,'18–29'),(2,'30–49'),(3,'50–64'),(4,'65+')]),
 'Sex (survey categories)':('F_SEX_FINAL',[(1,'Male'),(2,'Female')]),
 'Education':('F_EDUCCAT_FINAL',[(1,'College graduate or higher'),(2,'Some college'),(3,'High school or less')]),
 'Household income':('F_INCOME_RECODE_FINAL',[(3,'Under $30k'),(2,'$30k–<$75k'),(1,'$75k+')]),
 'Prior awareness':('STR1_W15',[(3,'None'),(2,'A little'),(1,'A lot')])
}
segments={}
for label,(var,codes) in mapping.items():
    segments[label]=[]
    for code,name in codes:
        a=A[A[var]==code]
        segments[label].append({'label':name,'n':len(a),'want':rate(a,a.want),'reject':rate(a,1-a.want)})

# Complete-case common sample for comparable models. Exclude unknown/refused on all inputs.
features=['Religious commitment','Age','Sex (survey categories)','Education','Moral judgment']
M=A.copy()
for label in features:
    var,codes=mapping[label]; M=M[M[var].isin([c for c,_ in codes])]
# Reference categories first; religiosity Low, age 18–29, sex male, college grad+, moral acceptable.
columns=['Intercept']; xs=[np.ones(len(M))]
for label in features:
    var,codes=mapping[label]
    for c,name in codes[1:]:
        columns.append(label+': '+name+' vs '+codes[0][1])
        xs.append((M[var].to_numpy()==c).astype(float))
X=np.column_stack(xs); y=M.want.to_numpy(); w=M[W].to_numpy()
w=w/w.mean()
demog_end=len(columns)-2
def fit(X,y,w):
    """Newton/IRLS weighted MLE; sandwich treats case-weighted scores as independent."""
    b=np.zeros(X.shape[1])
    for _ in range(100):
        p=expit(X@b); I=X.T@((w*p*(1-p))[:,None]*X); score=X.T@(w*(y-p))
        step=np.linalg.solve(I,score); b+=step
        if np.max(np.abs(step))<1e-10:break
    else: raise RuntimeError('Newton did not converge')
    p=expit(X@b); inv=np.linalg.inv(X.T@((w*p*(1-p))[:,None]*X))
    S=X*(w*(y-p))[:,None]
    cov=inv@(S.T@S)@inv
    se=np.sqrt(np.diag(cov))
    return b,se
def result(X,names,y,w):
    b,se=fit(X,y,w)
    return [{'term':name,'or':float(np.exp(v)),'low':float(np.exp(v-1.96*s)),'high':float(np.exp(v+1.96*s)),'p':float(2*norm.sf(abs(v/s)))} for name,v,s in zip(names,b,se)]
model1=result(X[:,:demog_end],columns[:demog_end],y,w)
model2=result(X,columns,y,w)
train,test=train_test_split(np.arange(len(y)),test_size=.25,random_state=2026,stratify=y)
def validation(mat):
    b,_=fit(mat[train],y[train],w[train])
    p=expit(mat[test]@b)
    return {'auc':float(roc_auc_score(y[test],p,sample_weight=w[test])),
            'brier':float(brier_score_loss(y[test],p,sample_weight=w[test]))}
base=np.repeat(np.average(y[train],weights=w[train]),len(test))
val={'baseline':{'auc':.5,'brier':float(brier_score_loss(y[test],base,sample_weight=w[test]))},
     'demographic':validation(X[:,:demog_end]),'full':validation(X)}
res={'survey_n':len(D),'answered_n':len(A),'missing_outcome_n':len(D)-len(A),'model_n':len(M),'excluded_from_answered':len(A)-len(M),
     'train_n':len(train),'test_n':len(test),'answered_want':rate(A,A.want),
     'overall':overall,'risks':risks,'segments':segments,'model1':model1,'model2':model2,'validation':val,
     'weights':{'min':float(D[W].min()),'max':float(D[W].max()),'sum':float(D[W].sum())}}
with open(out,'w',encoding='utf-8') as f:json.dump(res,f,ensure_ascii=False,indent=2)
print(json.dumps({k:v for k,v in res.items() if k not in ('overall','risks','segments')},indent=2))
print(json.dumps(segments,indent=2))
