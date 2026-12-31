# Re-runs the 8,192-model vibration of effects analysis for one measure and all-cause mortality
# (Patel, Burford & Ioannidis, J Clin Epidemiol 2015) and writes per-model results only.
# Usage: Rscript voe_nutrient.R <nhanes9904_VoE.Rdata> <out.json> LBXVIE log "Vitamin E (alpha-tocopherol) in blood, per 1 SD of log level"
# Input: nhanes9904_VoE.Rdata from github.com/chiragjp/voe (public NHANES 1999-2004).
suppressMessages({library(survival); library(parallel); library(jsonlite)})
a <- commandArgs(TRUE); load(a[1]); X <- a[3]; LOG <- a[4] == "log"
adj <- c("factor(SES_LEVEL)","factor(education)","factor(RIDRETH1)","factor(bmi)","any_cad","any_family_cad","any_diabetes",
  "any_cancer_self_report","current_past_smoking","drink_five_per_day","physical_activity","LBXTC","any_ht")
lab <- c("Income","Education","Race and ethnicity","Body mass index","Heart disease","Family heart disease","Diabetes","Cancer",
  "Smoking","Heavy drinking","Physical activity","Total cholesterol","Hypertension")
d <- mainTab; print(dictionary[dictionary$varname==X, c("varname","variable_description","series","N","ncases")]); print(table(d$SDDSRVYR, !is.na(d[[X]])))
cyc <- sort(unique(d$SDDSRVYR[!is.na(d[[X]])]))
d$w <- if (identical(as.numeric(cyc), c(1,2,3))) ifelse(d$SDDSRVYR == 3, d$WTMEC2YR/3, d$WTMEC2YR*2/3) else d$WTMEC2YR/length(cyc)
v <- c("PERMTH_EXM","MORTSTAT",X,"RIDAGEYR","male","area","w", all.vars(as.formula(paste("~",paste(adj,collapse="+")))))
d <- d[complete.cases(d[,v]) & d$w > 0, v]; cat("zero values", sum(d[[X]]<=0), "range", range(d[[X]]), "median", median(d[[X]]), "\n")
d$x <- as.numeric(scale(if (LOG) log(d[[X]] + (min(d[[X]])<=0)) else d[[X]]))
one <- function(m) {
  on <- which(bitwAnd(m, bitwShiftL(1L, 0:12)) > 0)
  f <- as.formula(paste("Surv(PERMTH_EXM,MORTSTAT)~x+RIDAGEYR+male", if(length(on)) paste("+",paste(adj[on],collapse="+")), "+cluster(area)"))
  s <- summary(coxph(f, d, weights=w))$coefficients["x",]
  c(s[["exp(coef)"]], s[["coef"]], s[["robust se"]], s[["Pr(>|z|)"]])
}
r <- do.call(rbind, mclapply(0:8191, one, mc.cores=8)); stopifnot(nrow(r) == 8192, !anyNA(r))
q <- quantile(r[,1], c(.01,.5,.99)); cat("RESULT",X,a[4],"n",nrow(d),"deaths",sum(d$MORTSTAT),"HR 1/50/99",round(q,3),"range",round(range(r[,1]),3),"share below 1",round(mean(r[,1]<1),3),"\n")
cat("p<.05 below 1:",sum(r[,4]<.05&r[,1]<1)," p<.05 above 1:",sum(r[,4]<.05&r[,1]>1)," min p",min(r[,4]),"median p",median(r[,4]),"none/all",round(r[1,1],3),round(r[8192,1],3),"p",r[1,4],r[8192,4],"\n")
for (j in 1:13) { on <- bitwAnd(0:8191,bitwShiftL(1L,j-1L))>0; cat(sprintf("%-22s with %.3f without %.3f | below 1: with %.2f without %.2f\n",lab[j],median(r[on,1]),median(r[!on,1]),mean(r[on,1]<1),mean(r[!on,1]<1))) }
write_json(list(source="Patel, Burford & Ioannidis, J Clin Epidemiol 2015", doi="10.1016/j.jclinepi.2015.05.029", exposure=a[5],
  outcome="All-cause mortality", n=nrow(d), deaths=sum(d$MORTSTAT), adjusters=lab, hr=round(r[,1],4)), a[2], auto_unbox=TRUE)
