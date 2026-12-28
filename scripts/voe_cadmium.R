# Re-runs the 8,192-model vibration of effects analysis for serum cadmium and all-cause
# mortality (Patel, Burford & Ioannidis, J Clin Epidemiol 2015) and writes per-model results only.
# Input: nhanes9904_VoE.Rdata from github.com/chiragjp/voe (public NHANES 1999-2004).
# Usage: Rscript voe_cadmium.R <nhanes9904_VoE.Rdata> <out.json>
suppressMessages({library(survival); library(parallel); library(jsonlite)})
a <- commandArgs(TRUE); load(a[1])
adj <- c("factor(SES_LEVEL)","factor(education)","factor(RIDRETH1)","factor(bmi)","any_cad","any_family_cad","any_diabetes",
  "any_cancer_self_report","current_past_smoking","drink_five_per_day","physical_activity","LBXTC","any_ht")
lab <- c("Income","Education","Race and ethnicity","Body mass index","Heart disease","Family heart disease","Diabetes","Cancer",
  "Smoking","Heavy drinking","Physical activity","Total cholesterol","Hypertension")
d <- mainTab
d$w <- ifelse(d$SDDSRVYR == 3, d$WTMEC2YR/3, d$WTMEC2YR*2/3)
v <- c("PERMTH_EXM","MORTSTAT","LBXBCD","RIDAGEYR","male","area","w", all.vars(as.formula(paste("~",paste(adj,collapse="+")))))
d <- d[complete.cases(d[,v]) & d$w > 0, v]
d$x <- as.numeric(scale(log(d$LBXBCD)))
one <- function(m) {
  on <- which(bitwAnd(m, bitwShiftL(1L, 0:12)) > 0)
  f <- as.formula(paste("Surv(PERMTH_EXM,MORTSTAT)~x+RIDAGEYR+male", if(length(on)) paste("+",paste(adj[on],collapse="+")), "+cluster(area)"))
  s <- summary(coxph(f, d, weights=w))$coefficients["x",]
  c(s[["exp(coef)"]], s[["coef"]], s[["robust se"]], s[["Pr(>|z|)"]])
}
r <- do.call(rbind, mclapply(0:8191, one, mc.cores=8))
stopifnot(nrow(r) == 8192, !anyNA(r))
q <- quantile(r[,1], c(.01,.5,.99)); cat("n",nrow(d),"deaths",sum(d$MORTSTAT),"HR",round(q,3),"RHR",round(q[3]/q[1],3),"P50",median(r[,4]),"P1/P99",quantile(r[,4],c(.01,.99)),"range",range(r[,1]),"\n")
sm <- bitwAnd(0:8191,256L)>0; cat("median HR smoking out/in",median(r[!sm,1]),median(r[sm,1]),"\n")
cat("none/all", r[1,1], r[8192,1], " max p", max(r[,4]), "\n")
write_json(list(source="Patel, Burford & Ioannidis, J Clin Epidemiol 2015", doi="10.1016/j.jclinepi.2015.05.029", exposure="Serum cadmium, per 1 SD of log level",
  outcome="All-cause mortality", n=nrow(d), deaths=sum(d$MORTSTAT), adjusters=lab, hr=round(r[,1],3), nlp=round(-log10(r[,4]),2)), a[2], auto_unbox=TRUE)
